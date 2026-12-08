# frozen_string_literal: true

require "test_helper"

# AC-77/AC-97/AC-101/AC-117: every STP hard boundary is enforced, in order.
class StpEngineTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
  end

  test "approves a low-dollar, low-risk, VIN-matching claim" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    result = StpEngine::Evaluator.call(claim)

    assert result.approved?, "expected approval, got #{result.reasons.inspect}"
    assert_empty result.reasons
  end

  test "rejects a claim above the configured cap" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    claim.update_columns(total_claimed_amount: 4_500)

    result = StpEngine::Evaluator.call(claim)

    assert_not result.approved?
    assert_equal "claim_amount_exceeds_cap", result.reason
  end

  # AC-77: "An aggregate fraud risk score between 0 and 100 is computed, categorizing the claim into Low (0-29), Medium (30-69), or High (70-100) risk tier, and claims with a fraud risk score >= 30 are automatically disqualified from straight-through auto-approval and routed to the manual adjuster queue."
  # Verifies: StpEngine::Evaluator disqualifies any claim with fraud_score >= 30 from straight-through auto-approval.
  test "rejects a claim whose fraud score reaches 30" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    claim.update_columns(fraud_score: 30, risk_tier: "medium")

    result = StpEngine::Evaluator.call(claim)

    assert_not result.approved?
    assert_includes result.reasons, "fraud_score_exceeds_threshold"
  end

  test "rejects a claim with PHI present" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    claim.update_columns(phi_present: true)

    assert_includes StpEngine::Evaluator.call(claim).reasons, "bodily_injury_phi_present"
  end

  test "rejects a claim whose VIN does not match the policy" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    claim.update_columns(vehicle_vin: "2T1BURHE0JC123456")

    assert_includes StpEngine::Evaluator.call(claim).reasons, "vin_mismatch"
  end

  test "rejects a claim with an unreadable estimate" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    claim.claim_documents.each { |document| document.update_columns(extracted_text: "") }
    claim.claim_documents.each do |document|
      DocumentExtraction.where(claim_document_id: document.id).delete_all
      DocumentParsing::Pipeline.call(document)
    end

    assert_includes StpEngine::Evaluator.call(claim.reload).reasons, "extraction_unreadable"
  end

  test "rejects a claim with a duplicate photo flag" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    FraudAssessment.create!(
      organization_id: @organization.id, claim_id: claim.id, fraud_score: 80,
      anomaly_flags: [ { "code" => "DUPLICATE_PHOTO_MATCH", "severity" => "critical" } ]
    )

    assert_includes StpEngine::Evaluator.call(claim.reload).reasons, "duplicate_photo_match"
  end

  test "rejects a claim whose policy is not active" do
    claim, policy, = build_stp_ready_claim(organization: @organization, user: @user)
    policy.update_columns(status: "cancelled")

    assert_includes StpEngine::Evaluator.call(claim.reload).reasons, "policy_not_active"
  end

  test "rejects a claim whose fraud agent failed" do
    claim, = build_stp_ready_claim(organization: @organization, user: @user)
    claim.update_columns(fraud_agent_failed: true)

    assert_includes StpEngine::Evaluator.call(claim.reload).reasons, "fraud_agent_failed"
  end
end
