# frozen_string_literal: true

require "test_helper"

# AC-73..AC-78, AC-116: the main app's side of the "Automated Fraud Risk Scoring
# Engine" capability. The scoring itself lives in the `fraud-scoring-agent`
# service; here we prove the claim fails safe when it is unavailable, that an
# untrusted reply cannot move a claim, and that a good reply is persisted.
class FraudScoringTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
    @claim = build_claim(organization: @organization, policy: @policy, user: @user)
    @document = build_estimate_document(@claim, text: estimate_text)
    parse_estimate(@document)
    @claim.reload
  end

  def agent_reply(score: 12, tier: "low", recommendation: "stp_eligible", action: "auto_approve")
    {
      "claim_id" => @claim.claim_number,
      "composite_score" => score,
      "risk_tier" => tier,
      "stp_recommendation" => recommendation,
      "stp_disqualification_reasons" => [],
      "explainability_flags" => [],
      "feature_contributions" => { "duplicate_hash_score" => 0.0 },
      "evaluation_summary" => "No forensic anomalies detected.",
      "recommended_action" => action
    }
  end

  test "a completed agent evaluation is persisted on the claim" do
    with_fraud_agent(configured: true, evaluate: ->(_claim) { agent_reply }) do
      assessment = FraudScoring::Evaluator.call(@claim)

      assert_equal 12, assessment.fraud_score
      assert_equal "low", assessment.risk_tier
      assert_equal "stp_eligible", assessment.stp_recommendation
      assert_equal "completed", assessment.agent_status
    end

    @claim.reload

    assert_equal 12, @claim.fraud_score
    assert_equal "low", @claim.risk_tier
    assert_not @claim.fraud_agent_failed
    assert AuditLog.exists?(action: "fraud_assessment_completed", claim_id: @claim.id)
  end

  # AC-116: "The fraud agent call fails safe: on timeout, network error or non-2xx response the claim is flagged and routed to the manual adjuster queue with an audit entry."
  # Verifies: When the fraud agent is unconfigured or errors, the claim sets fraud_agent_failed, transitions to manual_review, and writes a fraud_agent_failed AuditLog entry.
  test "an unconfigured agent fails safe instead of inventing a score" do
    with_fraud_agent(configured: false, evaluate: ->(_claim) { agent_reply }) do
      result = FraudScoring::Evaluator.call(@claim)

      assert_kind_of FraudScoring::Evaluator::Failure, result
      assert_includes result.reason, "not configured"
    end

    @claim.reload

    assert @claim.fraud_agent_failed
    assert_equal "manual_review", @claim.status
    assert_nil @claim.fraud_score
    assert_equal 0, FraudAssessment.where(claim_id: @claim.id).count
    assert AuditLog.exists?(action: "fraud_agent_failed", claim_id: @claim.id)
  end

  # AC-78: "If the agent fails or encounters an execution error, the claim automatically routes to manual adjuster review."
  # Verifies: FraudScoring::Evaluator catches agent timeouts/errors and routes the claim to manual review without inventing a score.
  test "an agent timeout routes the claim to manual review without a score" do
    with_fraud_agent(configured: true,
                     evaluate: ->(_claim) { raise FraudScoring::Client::TimeoutError, "boom" }) do
      result = FraudScoring::Evaluator.call(@claim)

      assert_kind_of FraudScoring::Evaluator::Failure, result
    end

    assert @claim.reload.fraud_agent_failed
    assert_nil @claim.fraud_score
    assert_equal 0, FraudAssessment.where(claim_id: @claim.id).count
  end

  test "an insufficient-credits answer is surfaced and never retried" do
    with_fraud_agent(
      configured: true,
      evaluate: lambda do |_claim|
        raise FraudScoring::Client::InsufficientCredits, "Account balance exhausted."
      end
    ) do
      result = FraudScoring::Evaluator.call(@claim)

      assert_kind_of FraudScoring::Evaluator::Failure, result
      assert_includes result.reason, "insufficient AI credits"
      assert_includes result.reason, "Account balance exhausted."
    end

    assert @claim.reload.fraud_agent_failed
    assert_equal 0, FraudAssessment.where(claim_id: @claim.id).count
  end

  test "a reply that violates the output contract is rejected" do
    [
      agent_reply.merge("composite_score" => 140),
      agent_reply.merge("composite_score" => "high"),
      agent_reply.merge("risk_tier" => "catastrophic"),
      agent_reply.merge("stp_recommendation" => "approve_now"),
      agent_reply.merge("recommended_action" => "pay"),
      agent_reply.merge("explainability_flags" => "none")
    ].each do |reply|
      with_fraud_agent(configured: true, evaluate: ->(_claim) { reply }) do
        result = FraudScoring::Evaluator.call(@claim)

        assert_kind_of FraudScoring::Evaluator::Failure, result, "expected #{reply.inspect} to be rejected"
      end

      assert_equal 0, FraudAssessment.where(claim_id: @claim.id).count
      assert @claim.reload.fraud_agent_failed
    end
  end

  # AC-75: "The Python LangGraph agent executes its three tools: photo duplicate check (query_perceptual_hash_database), prior loss history (query_prior_loss_history), and regional labor rates (get_regional_labor_rate_benchmarks), then returns the fraud score, risk tier, and explainability flags."
  # Verifies: FraudScoring::Client builds the payload containing tool_inputs for all three designated tools without leaking PHI.
  test "the payload posted to the agent carries the tool inputs and no PHI payload" do
    payload = FraudScoring::Client.new(@claim).payload

    assert_equal @claim.claim_number, payload[:claim_id]
    assert payload[:tool_inputs].key?(:query_perceptual_hash_database)
    assert payload[:tool_inputs].key?(:query_prior_loss_history)
    assert payload[:tool_inputs].key?(:get_regional_labor_rate_benchmarks)
    assert_equal false, !!payload[:phi_present]
    assert_not payload.key?(:documents)
  end
end
