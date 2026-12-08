# frozen_string_literal: true

require "test_helper"

# AC-82/AC-83/AC-84/AC-103..AC-109/AC-119/AC-121: the claim action endpoints.
class ClaimActionsApiTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "demo-actions")

    @policyholder = build_user(email: "holder-#{SecureRandom.hex(3)}@example.com",
                               name: "Alex Rivera")
    @adjuster = build_user(email: "adjuster-#{SecureRandom.hex(3)}@example.com",
                           name: "Brenda Vance")
    @other_adjuster = build_user(email: "adj2-#{SecureRandom.hex(3)}@example.com",
                                 name: "Sam Ortiz")
    @manager = build_user(email: "manager-#{SecureRandom.hex(3)}@example.com",
                          name: "Marcus Chen")

    add_membership(@policyholder, @organization, "policyholder")
    add_membership(@adjuster, @organization, "adjuster")
    add_membership(@other_adjuster, @organization, "adjuster")
    add_membership(@manager, @organization, "claims_manager")

    @policy = build_policy(organization: @organization, user: @policyholder)
    @shop = build_repair_shop(organization: @organization)

    @holder_token = login_and_get_token(@policyholder.email)
    @adjuster_token = login_and_get_token(@adjuster.email)
    @other_adjuster_token = login_and_get_token(@other_adjuster.email)
    @manager_token = login_and_get_token(@manager.email)
  end

  def stp_claim
    claim = build_claim(organization: @organization, policy: @policy, user: @policyholder,
                        repair_shop_id: @shop.id)
    claim.update_columns(fraud_score: 11, risk_tier: "low")
    document = build_estimate_document(claim, text: estimate_text)
    parse_estimate(document)
    claim.reload
  end

  def action_path(claim, action)
    "/api/#{@organization.slug}/claims/#{claim.id}/#{action}"
  end

  # The fraud capability belongs to the fraud-scoring-agent service; a submitted
  # claim is scored by it, so the low-risk verdict is stubbed here.
  def with_low_risk_agent(&block)
    reply = {
      "claim_id" => "CP-TEST", "composite_score" => 7, "risk_tier" => "low",
      "stp_recommendation" => "stp_eligible", "stp_disqualification_reasons" => [],
      "explainability_flags" => [], "feature_contributions" => { "duplicate_hash_score" => 0.0 },
      "evaluation_summary" => "No forensic anomalies detected.",
      "recommended_action" => "auto_approve"
    }
    with_fraud_agent(configured: true, evaluate: ->(_claim) { reply }, &block)
  end

  test "submitting an STP-eligible claim auto-approves and settles it" do
    claim = stp_claim

    with_low_risk_agent do
      post_json action_path(claim, "submit"), {}, @holder_token
    end

    assert_response :ok
    body = json_body

    assert_equal "auto_approved", body["status"]
    assert_equal true, body["stp"]["approved"]
    claim.reload

    assert_equal "auto_approved", claim.status
    assert_equal 1, claim.settlements.count
    assert claim.settlements.first.disbursement_reference.present?
  end

  # AC-101: "Claims exceeding threshold or failing fraud/coverage criteria transition to 'Under Review' and route to /claims/:id/status with estimated adjuster review SLA."
  # Verifies: POST /api/:org/claims/:id/submit transitions an over-cap claim to under_review with its stp disqualification reason.
  test "submitting a high-risk claim routes it to manual review with the reason" do
    claim = stp_claim
    claim.update_columns(total_claimed_amount: 9_000)

    with_low_risk_agent do
      post_json action_path(claim, "submit"), {}, @holder_token
    end

    assert_response :ok
    assert_equal "under_review", json_body["status"]
    assert_equal "claim_amount_exceeds_cap", json_body["stp"]["reasons"].first
    assert_equal "under_review", claim.reload.status
  end

  test "an adjuster claims a file and the lock is visible" do
    claim = stp_claim

    post_json action_path(claim, "lock"), {}, @adjuster_token

    assert_response :ok
    body = json_body

    assert_equal @adjuster.email, body["locked_by_email"]
    assert_equal "Brenda Vance", body["locked_by_name"]
    assert body["lock_expires_at"].present?
  end

  # AC-82: "Adjusters can pull an unassigned claim into their personal working docket using a single-click 'Claim File' action, applying a real-time concurrency lock displaying the holding adjuster's name to prevent peer collisions."
  # Verifies: Locking a claim assigns the holding adjuster and returns 409 Conflict if a peer adjuster attempts to lock it.
  test "a second adjuster gets 409 on a file held by someone else" do
    claim = stp_claim
    post_json action_path(claim, "lock"), {}, @adjuster_token
    assert_response :ok

    post_json action_path(claim, "lock"), {}, @other_adjuster_token

    assert_response :conflict
    assert_match(/locked by/i, json_body["message"])
  end

  # AC-119: "Claim locks are real: claiming sets holder name and expiry, releasing requires handoff notes, and a recurring job clears stale locks at shift end."
  # Verifies: Releasing a locked claim without handoff_notes returns 422 Unprocessable Entity.
  test "releasing without handoff notes is a 422" do
    claim = stp_claim
    post_json action_path(claim, "lock"), {}, @adjuster_token

    post_json action_path(claim, "unlock"), {}, @adjuster_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("handoff_notes")
  end

  test "releasing with handoff notes returns the file to the queue" do
    claim = stp_claim
    post_json action_path(claim, "lock"), {}, @adjuster_token

    post_json action_path(claim, "unlock"),
              { handoff_notes: "Called the claimant; awaiting the police report." }, @adjuster_token

    assert_response :ok
    claim.reload

    assert_nil claim.locked_by_email
    assert_match(/police report/, claim.handoff_notes)
    assert AuditLog.exists?(claim_id: claim.id, action: "claim_released")
  end

  test "a manager can reassign a file" do
    claim = stp_claim

    post_json action_path(claim, "assign"), { adjuster_email: @other_adjuster.email }, @manager_token

    assert_response :ok
    assert_equal @other_adjuster.email, claim.reload.assigned_adjuster_email
  end

  test "denying without a reason code and narrative is a 422" do
    claim = stp_claim

    post_json action_path(claim, "disposition"), { disposition: "denied" }, @adjuster_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("denial_reason_code")
    assert json_body["errors"].key?("adjuster_notes")
  end

  # AC-120: "Every adjudication disposition writes an immutable audit entry containing the decision, reason code, narrative and payment references."
  # Verifies: POST /claims/:id/disposition records the decision, reason code, and narrative on the claim and in AuditLog.
  test "denying with a reason code and narrative stores the decision and audits it" do
    claim = stp_claim

    post_json action_path(claim, "disposition"),
              { disposition: "denied", denial_reason_code: "POLICY_EXCLUSION",
                adjuster_notes: "Damage predates the policy inception date." }, @adjuster_token

    assert_response :ok
    claim.reload

    assert_equal "denied", claim.status
    assert_equal "POLICY_EXCLUSION", claim.denial_reason_code
    audit = AuditLog.where(claim_id: claim.id, action: "settlement_denied").last

    assert_includes audit.metadata_json["narrative"], "predates"
  end

  test "an SIU referral requires a narrative rationale" do
    claim = stp_claim

    post_json action_path(claim, "disposition"), { disposition: "siu_referral" }, @adjuster_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("adjuster_notes")

    post_json action_path(claim, "disposition"),
              { disposition: "siu_referral",
                adjuster_notes: "Duplicate damage photos found on a claim from March." },
              @adjuster_token

    assert_response :ok
    assert_equal "siu_referred", claim.reload.status
    assert AuditLog.exists?(claim_id: claim.id, action: "referred_to_siu")
  end

  test "risk cleared records the justification note" do
    claim = stp_claim

    post_json action_path(claim, "disposition"),
              { disposition: "risk_cleared",
                adjuster_notes: "Photo hash collision confirmed as a false positive." },
              @adjuster_token

    assert_response :ok
    claim.reload

    assert_equal "risk_cleared", claim.status
    assert_match(/false positive/, claim.adjuster_notes)
  end

  # AC-108: "Finalizing adjuster approval triggers automated deductible deduction charged to the policyholder's payment method on file and issues direct payment disbursement of the net settlement balance to the certified repair shop with real-time notifications to both parties."
  # Verifies: POST /claims/:id/disposition with approved creates the completed settlement and issues the direct disbursement reference.
  test "an adjuster approval creates the settlement and dispatches payment" do
    claim = stp_claim

    post_json action_path(claim, "disposition"),
              { disposition: "approved", approved_amount: 1_200, deductible_applied: 500,
                disbursement_type: "rtp", adjuster_notes: "Approved after photo review." },
              @adjuster_token

    assert_response :ok
    claim.reload

    assert_equal "approved", claim.status
    settlement = claim.settlements.last

    assert_equal "completed", settlement.payment_status
    assert_match(/\ASANDBOX-RTP-/, settlement.disbursement_reference)
  end

  # AC-103: "Only adjuster can submit settlement decisions on assigned claims at /adjuster/claims/:id."
  # Verifies: A policyholder attempting to submit a disposition receives 403 Forbidden.
  test "a policyholder cannot submit a disposition" do
    claim = stp_claim

    post_json action_path(claim, "disposition"),
              { disposition: "approved", approved_amount: 1_200 }, @holder_token

    assert_response :forbidden
  end

  test "PHI unlock needs certification, a justification and an MFA code" do
    claim = stp_claim
    document = build_estimate_document(claim, text: estimate_text, document_type: "medical_bill",
                                             is_phi: true)
    document.phi_payload = "PATIENT: Alex Rivera, DX: cervical strain"
    document.save!

    post_json action_path(claim, "phi_unlock"),
              { justification: "Reviewing the bodily injury claim", mfa_code: "123456" },
              @adjuster_token

    assert_response :forbidden

    certified = build_user(email: "certified-#{SecureRandom.hex(3)}@example.com",
                           name: "Certified Adjuster", phi_certified: true)
    add_membership(certified, @organization, "adjuster")
    certified_token = login_and_get_token(certified.email)

    post_json action_path(claim, "phi_unlock"), { justification: "too short" }, certified_token

    assert_response :unprocessable_entity
    assert json_body["errors"].key?("justification")

    post_json action_path(claim, "phi_unlock"),
              { justification: "Reviewing the bodily injury claim", mfa_code: "123456" },
              certified_token

    assert_response :ok
    body = json_body

    assert_equal true, body["unlocked"]
    assert_includes 840..900, body["expires_in_seconds"]
    assert_equal "PATIENT: Alex Rivera, DX: cervical strain", body["phi_documents"].first["decrypted_payload"]
    assert AuditLog.exists?(claim_id: claim.id, action: "phi_records_unlocked", phi_accessed: true)

    post_json action_path(claim, "phi_lock"), {}, certified_token

    assert_response :ok
    assert_nil PhiAccessGrant.active_for(claim: claim, user: certified)
  end

  test "a loaner request is recorded" do
    claim = stp_claim

    post_json action_path(claim, "loaner_request"), { note: "Need a loaner for 3 days" },
              @holder_token

    assert_response :ok
    assert_equal true, json_body["loaner_requested"]
    assert AuditLog.exists?(claim_id: claim.id, action: "loaner_requested")
  end

  test "a custom action on an unknown claim is a 404" do
    post_json "/api/#{@organization.slug}/claims/999999/lock", {}, @adjuster_token

    assert_response :not_found
  end

  test "a custom action from another organization is a 404" do
    other_org = build_organization(slug: "elsewhere")
    claim = stp_claim

    post_json "/api/#{other_org.slug}/claims/#{claim.id}/lock", {}, @adjuster_token

    assert_response :not_found
  end
end
