# frozen_string_literal: true

require "test_helper"

# The five declared AI API contracts, served on their tenant-scoped routes:
# authentication, tenant isolation, role gating, request validation, the
# structured output and the provider failure paths.
class ClaimIntelligenceApiTest < ActionDispatch::IntegrationTest
  setup do
    @organization = build_organization(slug: "ai-#{SecureRandom.hex(3)}")
    @other_organization = build_organization(slug: "ai-other-#{SecureRandom.hex(3)}")

    @policyholder = build_user(email: "holder-#{SecureRandom.hex(4)}@example.com",
                               name: "Alex Rivera")
    @stranger = build_user(email: "stranger-#{SecureRandom.hex(4)}@example.com",
                           name: "Sam Stranger")
    @adjuster = build_user(email: "adjuster-#{SecureRandom.hex(4)}@example.com",
                           name: "Brenda Vance")
    @outsider = build_user(email: "outsider-#{SecureRandom.hex(4)}@example.com",
                           name: "Otto Outside")

    add_membership(@policyholder, @organization, "policyholder")
    add_membership(@stranger, @organization, "policyholder")
    add_membership(@adjuster, @organization, "adjuster")
    add_membership(@outsider, @other_organization, "claims_manager")

    @policy = build_policy(organization: @organization, user: @policyholder)
    @stranger_policy = build_policy(organization: @organization, user: @stranger)
    @shop = build_repair_shop(organization: @organization)

    @holder_token = login_and_get_token(@policyholder.email)
    @stranger_token = login_and_get_token(@stranger.email)
    @adjuster_token = login_and_get_token(@adjuster.email)
    @outsider_token = login_and_get_token(@outsider.email)

    @claim = build_claim(organization: @organization, policy: @policy, user: @policyholder,
                         repair_shop_id: @shop.id)
    @document = build_estimate_document(@claim, text: estimate_text)
  end

  def extract_path(claim = @claim, document = @document, organization = @organization)
    "/api/#{organization.slug}/claims/#{claim.id}/documents/#{document.id}/extract"
  end

  def extraction_path(claim = @claim, document = @document, organization = @organization)
    "/api/#{organization.slug}/claims/#{claim.id}/documents/#{document.id}/extraction"
  end

  def fraud_path(claim = @claim, organization = @organization)
    "/api/#{organization.slug}/claims/#{claim.id}/fraud-assessment"
  end

  def stp_path(claim = @claim, organization = @organization)
    "/api/#{organization.slug}/claims/#{claim.id}/stp-evaluate"
  end

  # --- authentication and tenancy ----------------------------------------

  test "every capability route rejects an unauthenticated caller" do
    post extract_path, as: :json
    assert_response :unauthorized

    get extraction_path
    assert_response :unauthorized

    post fraud_path, as: :json
    assert_response :unauthorized

    get fraud_path
    assert_response :unauthorized

    post stp_path, as: :json
    assert_response :unauthorized
  end

  test "a member of another organization cannot reach these routes" do
    with_ai_provider(content: estimate_extraction) do
      post extract_path(@claim, @document, @other_organization),
           params: {}.to_json, headers: auth_headers(@outsider_token)

      assert_response :not_found
    end
  end

  test "a document id from another claim is not found" do
    other_claim = build_claim(organization: @organization, policy: @policy, user: @policyholder)
    other_document = build_estimate_document(other_claim, text: estimate_text)

    with_ai_provider(content: estimate_extraction) do
      post extract_path(@claim, other_document), params: {}.to_json,
                                                 headers: auth_headers(@holder_token)

      assert_response :not_found
    end
  end

  test "a policyholder cannot extract a claim that is not theirs" do
    with_ai_provider(content: estimate_extraction) do
      post extract_path, params: {}.to_json, headers: auth_headers(@stranger_token)

      assert_response :not_found
    end
  end

  # --- document extraction ------------------------------------------------

  test "extracting a document returns the structured extraction and its line items" do
    with_ai_provider(content: estimate_extraction) do |requests|
      post extract_path, params: {}.to_json, headers: auth_headers(@holder_token)

      assert_response :ok
      body = json_body

      assert_equal @claim.id, body["claim_id"]
      assert_equal "document_extraction", body.dig("job", "kind")
      assert_equal "completed", body.dig("job", "status")

      extraction = body["extraction"]

      assert_equal "completed", extraction["extraction_status"]
      assert_equal "1HGCR2F83HA120491", extraction["extracted_vin"]
      assert_equal "match", extraction["vin_match_status"]
      assert_equal true, extraction["financially_reconciled"]
      assert_equal 3, extraction["line_items"].size
      assert_equal %w[parts labor paint_materials], extraction["line_items"].map { |i| i["category"] }
      assert_equal 1, requests.size
    end
  end

  test "extraction rejects a document with no machine-readable text" do
    blank = build_estimate_document(@claim, text: "")

    with_ai_provider(content: estimate_extraction) do |requests|
      post extract_path(@claim, blank), params: {}.to_json, headers: auth_headers(@holder_token)

      assert_response :unprocessable_entity
      assert json_body["errors"].key?("document")
      assert_empty requests
    end
  end

  test "a provider failure answers 503 and stores nothing" do
    with_ai_provider(raise_error: Ai::Error::Timeout.new("timed out")) do
      post extract_path, params: {}.to_json, headers: auth_headers(@holder_token)

      assert_response :service_unavailable
      assert json_body["errors"].key?("base")
    end

    assert_equal 0, DocumentExtraction.count
  end

  test "an insufficient-credits answer is reported instead of a generic failure" do
    body = JSON.generate("error" => { "code" => "insufficient_credits",
                                      "message" => "Account balance exhausted." })

    with_ai_provider(body: body, status: 402) do
      post extract_path, params: {}.to_json, headers: auth_headers(@holder_token)

      assert_response :service_unavailable
      assert_includes json_body["errors"]["base"].first, "Account balance exhausted."
    end
  end

  test "the re-extract rate limit answers 429 on the sixth request in a minute" do
    with_ai_provider(content: estimate_extraction) do
      5.times do
        post extract_path, params: {}.to_json, headers: auth_headers(@holder_token)
        assert_response :ok
      end

      post extract_path, params: {}.to_json, headers: auth_headers(@holder_token)

      assert_response :too_many_requests
    end
  end

  test "the twenty-extraction cap per claim answers 429" do
    Api::ClaimIntelligenceController::MAX_EXTRACTIONS_PER_CLAIM.times do
      DocumentExtraction.create!(organization_id: @organization.id,
                                 claim_document_id: @document.id,
                                 extraction_status: "completed")
    end

    with_ai_provider(content: estimate_extraction) do |requests|
      post extract_path, params: {}.to_json, headers: auth_headers(@holder_token)

      assert_response :too_many_requests
      assert_empty requests
    end
  end

  test "the extraction is readable, tenant-scoped and empty until it has run" do
    get extraction_path, headers: auth_headers(@holder_token)
    assert_response :ok
    assert_nil json_body["extraction"]

    parse_estimate(@document)

    get extraction_path, headers: auth_headers(@holder_token)
    assert_response :ok
    extraction = json_body["extraction"]

    assert_equal 3, extraction["line_items"].size
    assert_equal "completed", extraction["extraction_status"]

    # Another org's manager cannot read it, and neither can a stranger holder.
    get extraction_path(@claim, @document, @other_organization),
        headers: auth_headers(@outsider_token)
    assert_response :not_found

    get extraction_path, headers: auth_headers(@stranger_token)
    assert_response :not_found
  end

  test "a PHI document is quarantined and exposes no clinical content" do
    phi_document = build_estimate_document(@claim, text: estimate_text,
                                          document_type: "medical_bill", is_phi: true)
    phi_document.phi_payload = "PATIENT: Alex Rivera, DX: cervical strain"
    phi_document.save!

    with_ai_provider(content: estimate_extraction) do |requests|
      post extract_path(@claim, phi_document), params: {}.to_json,
                                                headers: auth_headers(@holder_token)

      assert_response :ok
      assert_empty requests
    end

    extraction = json_body["extraction"]

    assert_equal "phi_quarantined", extraction["extraction_status"]
    assert_equal true, extraction["contains_phi"]
    assert_empty extraction["line_items"]
    assert_nil extraction["extracted_vin"]
    assert_not_includes response.body, "cervical"
  end

  # --- fraud assessment ---------------------------------------------------

  test "a policyholder cannot trigger a fraud re-assessment" do
    post fraud_path, params: {}.to_json, headers: auth_headers(@holder_token)

    assert_response :forbidden
  end

  test "an adjuster triggers the agent and the assessment is persisted" do
    reply = {
      "claim_id" => @claim.claim_number, "composite_score" => 8, "risk_tier" => "low",
      "stp_recommendation" => "stp_eligible", "stp_disqualification_reasons" => [],
      "explainability_flags" => [], "feature_contributions" => { "duplicate_hash_score" => 0.0 },
      "evaluation_summary" => "No anomalies.", "recommended_action" => "auto_approve"
    }

    with_fraud_agent(configured: true, evaluate: ->(_claim) { reply }) do
      post fraud_path, params: {}.to_json, headers: auth_headers(@adjuster_token)

      assert_response :ok
      assessment = json_body["assessment"]

      assert_equal 8, assessment["fraud_score"]
      assert_equal "low", assessment["risk_tier"]
      assert_equal "completed", assessment["agent_status"]
    end

    assert_equal 8, @claim.reload.fraud_score
  end

  test "an agent failure answers 503 with the fail-safe flag" do
    with_fraud_agent(configured: true,
                     evaluate: ->(_claim) { raise FraudScoring::Client::Error, "unreachable" }) do
      post fraud_path, params: {}.to_json, headers: auth_headers(@adjuster_token)

      assert_response :service_unavailable
      assert_equal true, json_body["fraud_agent_failed"]
      assert_equal "agent_failed", json_body["error"]
    end

    assert_equal "manual_review", @claim.reload.status
  end

  test "the assessment is readable by the policyholder who owns the claim" do
    get fraud_path, headers: auth_headers(@holder_token)
    assert_response :ok
    assert_nil json_body["assessment"]

    FraudAssessment.create!(organization_id: @organization.id, claim_id: @claim.id,
                            fraud_score: 42, risk_tier: "medium",
                            anomaly_flags: [ { "code" => "LABOR_RATE_INFLATED" } ],
                            evaluation_summary: "Inflated labour rate.")

    get fraud_path, headers: auth_headers(@holder_token)
    assert_response :ok

    assessment = json_body["assessment"]

    assert_equal 42, assessment["fraud_score"]
    assert_equal [ { "code" => "LABOR_RATE_INFLATED" } ], assessment["explainability_flags"]

    get fraud_path, headers: auth_headers(@stranger_token)
    assert_response :not_found
  end

  # --- straight-through evaluation ---------------------------------------

  test "an eligible claim is auto-approved and settled" do
    parse_estimate(@document)
    @claim.update_columns(fraud_score: 11, risk_tier: "low")

    post stp_path, params: {}.to_json, headers: auth_headers(@adjuster_token)

    assert_response :ok
    body = json_body

    assert_equal true, body["approved"]
    assert_empty body["reasons"]
    assert_equal "auto_approved", body["claim_status"]
    assert_equal "completed", body.dig("settlement", "payment_status")
  end

  test "an ineligible claim is routed with its reasons and no settlement" do
    parse_estimate(@document)
    @claim.update_columns(fraud_score: 88, risk_tier: "high")

    post stp_path, params: {}.to_json, headers: auth_headers(@adjuster_token)

    assert_response :ok

    assert_equal false, json_body["approved"]
    assert_includes json_body["reasons"], "fraud_score_exceeds_threshold"
    assert_nil json_body["settlement"]
  end

  test "a policyholder cannot run the STP engine" do
    post stp_path, params: {}.to_json, headers: auth_headers(@holder_token)

    assert_response :forbidden
  end
end
