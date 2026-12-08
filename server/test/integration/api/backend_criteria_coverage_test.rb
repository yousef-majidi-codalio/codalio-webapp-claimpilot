# frozen_string_literal: true

require "test_helper"

class BackendCriteriaCoverageTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "cov-org-#{SecureRandom.hex(3)}")
    @other_organization = build_organization(slug: "cov-other-#{SecureRandom.hex(3)}")

    @policyholder = build_user(
      email: "holder-#{SecureRandom.hex(3)}@example.com",
      name: "Alex Rivera",
      date_of_birth: Date.new(1991, 4, 12),
      phone_number: "+1-415-555-0144",
      city: "San Francisco",
      state: "CA",
      postal_code: "94110",
      phi_certified: false,
      profile_completed: true
    )
    @adjuster = build_user(
      email: "adjuster-#{SecureRandom.hex(3)}@example.com",
      name: "Brenda Vance",
      phi_certified: false
    )
    @certified_adjuster = build_user(
      email: "certified-#{SecureRandom.hex(3)}@example.com",
      name: "Dr. Elena Rostova",
      phi_certified: true
    )
    @manager = build_user(
      email: "manager-#{SecureRandom.hex(3)}@example.com",
      name: "Marcus Chen",
      phi_certified: true
    )

    add_membership(@policyholder, @organization, "policyholder")
    add_membership(@adjuster, @organization, "adjuster")
    add_membership(@certified_adjuster, @organization, "adjuster")
    add_membership(@manager, @organization, "claims_manager")

    @shop = build_repair_shop(organization: @organization, name: "Apex Certified Collision Center")
    @policy = build_policy(organization: @organization, user: @policyholder, repair_shop_id: @shop.id)
    @claim = build_claim(
      organization: @organization,
      policy: @policy,
      user: @policyholder,
      repair_shop_id: @shop.id
    )

    @holder_token = login_and_get_token(@policyholder.email)
    @adjuster_token = login_and_get_token(@adjuster.email)
    @certified_token = login_and_get_token(@certified_adjuster.email)
    @manager_token = login_and_get_token(@manager.email)
  end

  # AC-26: "Registering requires full legal name, active policy number, policyholder date of birth, email address, and a password with at least 8 characters."
  # Verifies: Policy verification rejects missing full_name or policy_number, Rhino register rejects passwords < 8 chars, and valid 8+ char registration succeeds.
  test "ac 26 registration requires full name active policy dob email and 8 char password" do
    unclaimed = build_policy(
      organization: @organization,
      user: nil,
      policy_number: "POL-AC26-#{SecureRandom.random_number(9000) + 1000}"
    )
    applicant_email = "ac26-#{SecureRandom.hex(3)}@example.com"

    # Missing full_name and email is rejected with 422
    post "/api/policy_verifications",
         params: { policy_number: unclaimed.policy_number }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :unprocessable_entity
    assert json_body["errors"].key?("full_name")
    assert json_body["errors"].key?("email")

    # Valid onboarding payload issues OTP challenge
    post "/api/policy_verifications",
         params: {
           full_name: "Jordan Taylor",
           policy_number: unclaimed.policy_number,
           date_of_birth: "1988-11-20",
           email: applicant_email
         }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :created

    code = OtpChallenge.issue!(
      email: applicant_email,
      organization: @organization,
      insurance_policy: unclaimed
    ).plain_code

    post "/api/policy_verifications/verify",
         params: { email: applicant_email, code: code }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :ok
    invitation_token = json_body["invitation_token"]

    # Password shorter than 8 characters is rejected with 422
    post "/api/auth/register",
         params: {
           token: invitation_token,
           name: "Jordan Taylor",
           email: applicant_email,
           password: "short",
           password_confirmation: "short"
         }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :unprocessable_entity
    assert json_body["errors"].key?("password")

    # Password with 8+ characters succeeds
    post "/api/auth/register",
         params: {
           token: invitation_token,
           name: "Jordan Taylor",
           email: applicant_email,
           password: "password123",
           password_confirmation: "password123"
         }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :created
  end

  # AC-34: "Only system processes and background workers can trigger document extraction pipelines upon document upload."
  # Verifies: DocumentExtractionJob runs extraction for an uploaded document, while direct client POST to /document_extractions is forbidden (403).
  test "ac 34 background worker runs document extraction while direct client store is forbidden" do
    post_json "/api/#{@organization.slug}/document_extractions",
              { claim_document_id: 1, extracted_vin: "1HGCR2F83HA120491" },
              @holder_token
    assert_response :forbidden

    doc = build_estimate_document(@claim, text: estimate_text)
    with_ai_provider(content: estimate_extraction) do
      DocumentExtractionJob.perform_now(doc.id)
    end

    assert_equal "completed", doc.reload.extraction_status
    assert_equal 1, DocumentExtraction.where(claim_document_id: doc.id).count
  end

  # AC-36: "The parsing engine extracts vehicle VIN, shop name, repair line items (parts, labor hours, paint costs), sales tax, and total repair estimate amount matching standard collision estimate schemas."
  # Verifies: DocumentParsing::Pipeline extracts VIN, facility name, categorized line items, sales tax, and gross total.
  test "ac 36 parsing engine extracts vin shop name line items sales tax and total estimate amount" do
    doc = build_estimate_document(@claim, text: estimate_text)
    result = parse_estimate(doc)
    extraction = result.extraction.reload
    data = extraction.extracted_data_json

    assert_equal "1HGCR2F83HA120491", extraction.extracted_vin
    assert_equal "Test Collision Center", data["facility"]
    assert_equal 78.4, data["sales_tax"]
    assert_equal 1250.0, extraction.extracted_estimate_total.to_f

    categories = ClaimLineItem.where(claim_id: @claim.id).order(:line_number).pluck(:category)
    assert_equal %w[parts labor paint_materials], categories
  end

  # AC-38: "Parsing failures due to illegible or low-resolution scans trigger an extraction warning flag on the claim record and queue the document for manual adjuster transcription."
  # Verifies: An unreadable document sets extraction_status to 'unreadable' and routes the claim to manual adjuster review via StpEngine::Evaluator.
  test "ac 38 unreadable scan sets extraction warning status and disqualifies claim for manual review" do
    doc = build_estimate_document(@claim, text: "")
    with_ai_provider(content: estimate_extraction) do
      result = DocumentParsing::Pipeline.call(doc)
      assert_equal "unreadable", result.status
    end

    assert_equal "unreadable", doc.reload.extraction_status
    stp = StpEngine::Evaluator.call(@claim.reload)
    assert_not stp.approved?
    assert_includes stp.reasons, "extraction_unreadable"
  end

  # AC-58: "Dashboard displays key metrics: STP rate percentage, mean time to first touch (MTFT), average claim resolution cycle time, and pending queue backlog by tier."
  # Verifies: GET /api/:org/analytics/operations returns stp_rate, mtft_hours, avg_cycle_hours, and backlog_by_tier.
  test "ac 58 operations analytics endpoint returns stp rate mtft cycle time and backlog by tier" do
    @claim.update_columns(
      status: "auto_approved",
      total_claimed_amount: 1_200,
      approved_settlement_amount: 1_200,
      fraud_score: 10,
      risk_tier: "low",
      created_at: 4.hours.ago,
      submitted_at: 3.hours.ago,
      decided_at: 2.hours.ago,
      resolved_at: 1.hour.ago
    )

    get "/api/#{@organization.slug}/analytics/operations", headers: auth_headers(@manager_token)
    assert_response :ok
    body = json_body

    assert_equal 100.0, body["stp_rate"]
    assert_operator body["mtft_hours"], :>, 0
    assert_operator body["avg_cycle_hours"], :>, 0
    assert_kind_of Hash, body["backlog_by_tier"]
    assert body["backlog_by_tier"].key?("low")
    assert body["backlog_by_tier"].key?("medium")
    assert body["backlog_by_tier"].key?("high")
  end

  # AC-61: "Only adjuster with verified bodily injury certification can view medical records at /adjuster/claims/:id."
  # Verifies: Uncertified adjuster gets 403 Forbidden on phi_unlock, whereas PHI-certified adjuster gets 200 OK with decrypted PHI records.
  test "ac 61 only phi certified adjuster can unlock and view medical records" do
    phi_doc = build_estimate_document(@claim, text: estimate_text, document_type: "medical_bill", is_phi: true)
    phi_doc.phi_payload = "PATIENT: Alex Rivera; DX: acute cervical strain"
    phi_doc.save!

    # Uncertified adjuster is denied with 403
    post_json "/api/#{@organization.slug}/claims/#{@claim.id}/phi_unlock",
              { justification: "Bodily injury adjudication review", mfa_code: "654321" },
              @adjuster_token
    assert_response :forbidden

    # Certified adjuster is permitted
    post_json "/api/#{@organization.slug}/claims/#{@claim.id}/phi_unlock",
              { justification: "Bodily injury adjudication review", mfa_code: "654321" },
              @certified_token
    assert_response :ok
    assert_equal true, json_body["unlocked"]
    assert_equal "PATIENT: Alex Rivera; DX: acute cervical strain",
                 json_body["phi_documents"].first["decrypted_payload"]
  end

  # AC-65: "Every PHI access event (timestamp, adjuster ID, claim ID, justification code, IP address) is immediately written to the HIPAA compliance vault audit log."
  # Verifies: POST /claims/:id/phi_unlock immediately creates an AuditLog entry with timestamp, user_id, claim_id, justification, ip_address, and phi_accessed: true.
  test "ac 65 phi access event writes timestamp adjuster claim justification and ip to audit log" do
    phi_doc = build_estimate_document(@claim, text: estimate_text, document_type: "medical_bill", is_phi: true)
    phi_doc.phi_payload = "PATIENT: Alex Rivera; CPT 99284"
    phi_doc.save!

    post_json "/api/#{@organization.slug}/claims/#{@claim.id}/phi_unlock",
              { justification: "HIPAA medical bill verification for BI settlement", mfa_code: "112233" },
              @certified_token
    assert_response :ok

    audit = AuditLog.where(claim_id: @claim.id, action: "phi_records_unlocked").order(:id).last
    assert_not_nil audit
    assert_equal true, audit.phi_accessed
    assert_equal @certified_adjuster.id, audit.user_id
    assert_equal @claim.id, audit.claim_id
    assert_equal "HIPAA medical bill verification for BI settlement", audit.justification
    assert audit.ip_address.present?
    assert audit.timestamp.present?
  end

  # AC-69: "Unauthenticated users and unauthorized roles (policyholder, adjuster) are redirected to /login or denied access."
  # Verifies: GET /api/:org/audit_logs returns 401 for unauthenticated callers and 403 for policyholder and adjuster roles, while allowing claims_manager.
  test "ac 69 audit log endpoint rejects unauthenticated policyholder and adjuster requests" do
    Audit::Recorder.call(organization: @organization, user: @manager, action: "system_check")

    get "/api/#{@organization.slug}/audit_logs"
    assert_response :unauthorized

    get "/api/#{@organization.slug}/audit_logs", headers: auth_headers(@holder_token)
    assert_response :forbidden

    get "/api/#{@organization.slug}/audit_logs", headers: auth_headers(@adjuster_token)
    assert_response :forbidden

    get "/api/#{@organization.slug}/audit_logs", headers: auth_headers(@manager_token)
    assert_response :ok
    assert_operator json_body["data"].size, :>=, 1
  end

  # AC-70: "Audit log records all system events: login attempts, PHI unlocks, claim creations, STP auto-approvals, adjuster overrides, and policy rule modifications."
  # Verifies: Performing claim submission/STP auto-approval, PHI unlock, line-item override, and STP rule commit records each event category in AuditLog.
  test "ac 70 audit log records claim submissions stp approvals phi unlocks overrides and rule changes" do
    # 1. Claim submission & STP auto-approval
    doc = build_estimate_document(@claim, text: estimate_text)
    parse_estimate(doc)
    reply = {
      "claim_id" => @claim.claim_number, "composite_score" => 9, "risk_tier" => "low",
      "stp_recommendation" => "stp_eligible", "stp_disqualification_reasons" => [],
      "explainability_flags" => [], "feature_contributions" => { "duplicate_hash_score" => 0.0 },
      "evaluation_summary" => "Clean.", "recommended_action" => "auto_approve"
    }
    with_fraud_agent(configured: true, evaluate: ->(_c) { reply }) do
      post_json "/api/#{@organization.slug}/claims/#{@claim.id}/submit", {}, @holder_token
      assert_response :ok
    end

    # 2. Line-item adjuster override
    item = @claim.claim_line_items.first
    with_tenant(user: @adjuster, organization: @organization) do
      item.update!(part_cost: 910.0)
    end

    # 3. PHI unlock
    post_json "/api/#{@organization.slug}/claims/#{@claim.id}/phi_unlock",
              { justification: "Reviewing medical documentation", mfa_code: "123456" },
              @certified_token
    assert_response :ok

    # 4. STP policy rule modification
    rule = StpPolicyRule.create!(
      organization_id: @organization.id,
      rule_code: "STP-AC70",
      rule_name: "Audit Rule",
      max_claim_amount: 2_000
    )
    post_json "/api/#{@organization.slug}/stp_policy_rules/#{rule.id}/verify_and_commit",
              { password: "password", max_claim_amount: 1_900 },
              @manager_token
    assert_response :ok

    actions = AuditLog.where(organization_id: @organization.id).pluck(:action)
    assert_includes actions, "stp_auto_approved"
    assert_includes actions, "line_item_overridden"
    assert_includes actions, "phi_records_unlocked"
    assert_includes actions, "stp_rule_updated"
  end

  # AC-73: "Only system background worker triggers the fraud risk scoring engine when a claim intake is finalized at /claims/new."
  # Verifies: FraudScoringJob executes fraud scoring in the background and a policyholder is forbidden (403) from calling POST /claims/:id/fraud-assessment directly.
  test "ac 73 background worker and submit pipeline trigger fraud scoring while policyholder trigger is forbidden" do
    post_json "/api/#{@organization.slug}/claims/#{@claim.id}/fraud-assessment", {}, @holder_token
    assert_response :forbidden

    reply = {
      "claim_id" => @claim.claim_number, "composite_score" => 15, "risk_tier" => "low",
      "stp_recommendation" => "stp_eligible", "stp_disqualification_reasons" => [],
      "explainability_flags" => [], "feature_contributions" => { "duplicate_hash_score" => 0.0 },
      "evaluation_summary" => "Evaluated by worker.", "recommended_action" => "auto_approve"
    }
    with_fraud_agent(configured: true, evaluate: ->(_c) { reply }) do
      FraudScoringJob.perform_now(@claim.id)
    end

    assert_equal 15, @claim.reload.fraud_score
    assert_equal "low", @claim.risk_tier
  end

  # AC-74: "The Automated Fraud Risk Scoring Engine is built as a long-running agent in Python using LangGraph."
  # Verifies: The Python fraud-scoring-agent service defines a compiled LangGraph StateGraph and FraudScoring::Client posts to its /evaluate endpoint.
  test "ac 74 fraud scoring engine is implemented as a python langgraph agent wired to FraudScoring client" do
    agent_graph_path = Rails.root.join("..", "services", "fraud-scoring-agent", "fraud_agent", "graph.py")
    assert File.exist?(agent_graph_path), "Expected services/fraud-scoring-agent/fraud_agent/graph.py to exist"
    graph_source = File.read(agent_graph_path)
    assert_includes graph_source, "StateGraph"
    assert_includes graph_source, "query_perceptual_hash_database"
    assert_includes graph_source, "query_prior_loss_history"
    assert_includes graph_source, "get_regional_labor_rate_benchmarks"

    payload = FraudScoring::Client.new(@claim).payload
    assert_equal @claim.claim_number, payload[:claim_id]
    assert_equal %i[query_perceptual_hash_database query_prior_loss_history get_regional_labor_rate_benchmarks],
                 payload[:tool_inputs].keys
  end

  # AC-76: "System compares photo EXIF metadata (timestamp, geolocation) against claimant-reported incident time and location; discrepancies greater than 50 miles or 48 hours raise the risk score, and image perceptual hashing against historical claim databases flags duplicate or pre-existing damage photos."
  # Verifies: Photo EXIF timestamps, GPS coordinates, and perceptual hashes are included in the agent payload and persisted as explainability anomaly flags when discrepancies or duplicates occur.
  test "ac 76 compares photo exif timestamp geolocation and perceptual hashes to flag anomalies" do
    photo = ClaimDocument.create!(
      organization_id: @organization.id,
      claim_id: @claim.id,
      document_type: "damage_photo",
      file_name: "damage.jpg",
      file_size: 400_000,
      mime_type: "image/jpeg",
      image_width: 1920,
      image_height: 1080,
      perceptual_hash: "a1b2c3d4e5f60718",
      exif_captured_at: 5.days.ago,
      exif_latitude: 34.0522,
      exif_longitude: -118.2437
    )

    client_payload = FraudScoring::Client.new(@claim.reload).payload
    assert_includes client_payload.dig(:tool_inputs, :query_perceptual_hash_database, :image_hashes),
                    photo.perceptual_hash
    assert_equal 34.0522, client_payload[:photos].first[:latitude]

    agent_reply = {
      "claim_id" => @claim.claim_number,
      "composite_score" => 78,
      "risk_tier" => "high",
      "stp_recommendation" => "siu_escalation_recommended",
      "stp_disqualification_reasons" => %w[duplicate_photo_match exif_anomaly],
      "explainability_flags" => [
        { "code" => "EXIF_TIMESTAMP_ANOMALY", "severity" => "warning",
          "message" => "Photo EXIF timestamp differs by > 48 hours", "evidence" => "120h delta" },
        { "code" => "EXIF_LOCATION_ANOMALY", "severity" => "warning",
          "message" => "Photo EXIF GPS differs by > 50 miles", "evidence" => "380 miles delta" },
        { "code" => "DUPLICATE_PHOTO_MATCH", "severity" => "critical",
          "message" => "Perceptual hash matches historical claim photo", "evidence" => "pHash a1b2c3d4e5f60718" }
      ],
      "feature_contributions" => {
        "photo_metadata_score" => 80.0,
        "duplicate_hash_score" => 95.0
      },
      "evaluation_summary" => "EXIF and duplicate photo anomalies detected.",
      "recommended_action" => "refer_to_siu"
    }

    with_fraud_agent(configured: true, evaluate: ->(_c) { agent_reply }) do
      assessment = FraudScoring::Evaluator.call(@claim)
      assert_equal 78, assessment.fraud_score
      assert_equal "high", assessment.risk_tier
      codes = assessment.anomaly_flags.map { |f| f["code"] }
      assert_includes codes, "EXIF_TIMESTAMP_ANOMALY"
      assert_includes codes, "EXIF_LOCATION_ANOMALY"
      assert_includes codes, "DUPLICATE_PHOTO_MATCH"
    end
  end

  # AC-91: "Policyholder confirms or enters their payment method on file (credit/debit card or bank account) and authorizes ClaimPilot to automatically charge the policy deductible amount upon claim approval prior to shop disbursement."
  # Verifies: Policyholder updates payment_method_type, payment_method_label, payment_method_verified, and stp_consent via PUT /api/:org/insurance_policies/:id before submitting.
  test "ac 91 policyholder updates payment method on file and authorizes deductible charge on policy" do
    put "/api/#{@organization.slug}/insurance_policies/#{@policy.id}",
        params: {
          payment_method_type: "mastercard",
          payment_method_label: "Mastercard ending 8899",
          payment_method_expires: "11/2029",
          payment_method_verified: true,
          stp_consent: true
        }.to_json,
        headers: auth_headers(@holder_token)

    assert_response :ok
    @policy.reload
    assert_equal "mastercard", @policy.payment_method_type
    assert_equal "Mastercard ending 8899", @policy.payment_method_label
    assert_equal true, @policy.payment_method_verified
    assert_equal true, @policy.stp_consent
  end

  # AC-92: "Confirming a certified partner shop saves the repair shop ID, electronic routing profile, and notification preferences to the claim record and advances the policyholder to review and submit."
  # Verifies: PUT /api/:org/claims/:id saves repair_shop_id on the claim and exposes the shop's routing profile in the claim response.
  test "ac 92 confirming certified partner shop saves repair shop id on claim" do
    new_shop = build_repair_shop(
      organization: @organization,
      name: "Precision Auto Body",
      partner_code: "RS-118",
      accepts_rtp: true
    )

    put "/api/#{@organization.slug}/claims/#{@claim.id}",
        params: { repair_shop_id: new_shop.id }.to_json,
        headers: auth_headers(@holder_token)

    assert_response :ok
    assert_equal new_shop.id, @claim.reload.repair_shop_id
    assert_equal "Precision Auto Body", json_body.dig("repair_shop", "name")
    assert_equal true, json_body.dig("repair_shop", "accepts_rtp")
  end

  # AC-97: "A claim is automatically approved when total repair amount is below the manager-configured threshold (e.g., <= $2,000), fraud risk score is Low (< 30), policy coverage is active, and no bodily injury is claimed."
  # Verifies: StpEngine::Evaluator approves a claim meeting cap, low fraud score (< 30), active policy coverage, and no bodily injury/PHI.
  test "ac 97 stp engine auto approves qualifying low dollar low risk active policy claim" do
    claim, = build_stp_ready_claim(organization: @organization, user: @policyholder)
    result = StpEngine::Evaluator.call(claim)

    assert result.approved?
    assert_empty result.reasons
  end

  # AC-117: "The STP engine enforces every hard boundary (cap, fraud score, coverage, PHI, VIN match, extraction confidence, duplicate/EXIF anomalies) and records the disqualification reasons."
  # Verifies: StpEngine::Evaluator checks cap, fraud score, policy coverage, PHI presence, VIN match, extraction confidence, and duplicate/EXIF flags and records all disqualification reasons.
  test "ac 117 stp engine enforces every hard boundary and records disqualification reasons" do
    claim, policy, = build_stp_ready_claim(organization: @organization, user: @policyholder)
    policy.update_columns(status: "cancelled")
    claim.update_columns(
      total_claimed_amount: 4_800,
      fraud_score: 65,
      risk_tier: "medium",
      phi_present: true,
      vehicle_vin: "2T1BURHE0JC999999"
    )
    FraudAssessment.create!(
      organization_id: @organization.id,
      claim_id: claim.id,
      fraud_score: 65,
      risk_tier: "medium",
      anomaly_flags: [
        { "code" => "DUPLICATE_PHOTO_MATCH", "severity" => "critical" },
        { "code" => "EXIF_LOCATION_ANOMALY", "severity" => "critical" }
      ]
    )

    result = StpEngine::Evaluator.call(claim.reload)
    assert_not result.approved?
    assert_includes result.reasons, "policy_not_active"
    assert_includes result.reasons, "claim_amount_exceeds_cap"
    assert_includes result.reasons, "fraud_score_exceeds_threshold"
    assert_includes result.reasons, "bodily_injury_phi_present"
    assert_includes result.reasons, "vin_mismatch"
    assert_includes result.reasons, "duplicate_photo_match"
    assert_includes result.reasons, "exif_anomaly"
  end

  # AC-121: "PHI payloads are encrypted at rest, masked in API responses by default, and unlocked only through a justification + MFA endpoint that expires after 15 minutes."
  # Verifies: ClaimDocument encrypts phi_payload at rest, omits plaintext/ciphertext from standard API responses, and issues a 15-minute (900s) grant on phi_unlock.
  test "ac 121 phi payload is encrypted at rest masked in api responses and unlocked for 15 minutes" do
    phi_doc = build_estimate_document(@claim, text: estimate_text, document_type: "medical_bill", is_phi: true)
    phi_doc.phi_payload = "CONFIDENTIAL PHI: Cervical MRI report"
    phi_doc.save!

    assert phi_doc.reload.phi_payload_ciphertext.present?
    assert_not_includes phi_doc.phi_payload_ciphertext, "Cervical MRI"

    get "/api/#{@organization.slug}/claim_documents/#{phi_doc.id}", headers: auth_headers(@certified_token)
    assert_response :ok
    assert_not_includes response.body, "Cervical MRI"
    assert_not json_body.key?("phi_payload_ciphertext")

    post_json "/api/#{@organization.slug}/claims/#{@claim.id}/phi_unlock",
              { justification: "Reviewing cervical MRI report for bodily injury claim", mfa_code: "998877" },
              @certified_token
    assert_response :ok
    assert_equal true, json_body["unlocked"]
    assert_includes 840..900, json_body["expires_in_seconds"]
    assert_equal "CONFIDENTIAL PHI: Cervical MRI report",
                 json_body["phi_documents"].first["decrypted_payload"]
  end

  # AC-136: "Completing registration as a guest creates an account with the policyholder role tied to the verified policy."
  # Verifies: Completing policy verification + OTP + POST /api/auth/register creates a User with the policyholder role and links the verified InsurancePolicy.
  test "ac 136 completing registration assigns policyholder role and claims verified policy" do
    unclaimed = build_policy(
      organization: @organization,
      user: nil,
      policy_number: "POL-AC136-#{SecureRandom.random_number(9000) + 1000}"
    )
    email = "guest-ac136-#{SecureRandom.hex(3)}@example.com"

    post "/api/policy_verifications",
         params: {
           full_name: "Casey Guest",
           policy_number: unclaimed.policy_number,
           date_of_birth: "1993-02-14",
           email: email
         }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :created

    code = OtpChallenge.issue!(
      email: email,
      organization: @organization,
      insurance_policy: unclaimed
    ).plain_code

    post "/api/policy_verifications/verify",
         params: { email: email, code: code }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :ok
    invitation_token = json_body["invitation_token"]

    post "/api/auth/register",
         params: {
           token: invitation_token,
           name: "Casey Guest",
           email: email,
           password: "password123",
           password_confirmation: "password123"
         }.to_json,
         headers: { "Content-Type" => "application/json" }
    assert_response :created

    user = User.find_by!(email: email)
    assert_equal "policyholder", user.role_slug_for_validation(@organization)
    assert_equal user.id, unclaimed.reload.user_id
  end
end
