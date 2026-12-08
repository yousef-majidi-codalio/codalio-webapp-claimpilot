# frozen_string_literal: true

module FraudScoring
  # Runs fraud scoring for a claim and persists the outcome (Extra E7, AC-116).
  #
  # The scoring itself is the "Automated Fraud Risk Scoring Engine" capability,
  # owned by the `fraud-scoring-agent` service (see .codalio/service-plan.json).
  # This class is the main app's client side of that contract:
  #
  #   * agent configured          -> evaluated, validated and persisted;
  #   * agent not configured      -> fail safe: no score is invented, the claim is
  #                                  flagged `fraud_agent_failed` and routed to the
  #                                  manual adjuster queue;
  #   * error/timeout/non-2xx     -> the same fail safe, with an audit row.
  #
  # There is deliberately no in-app scorer: a heuristic stand-in would be a
  # second, unreviewed implementation of the capability.
  class Evaluator
    Failure = Struct.new(:claim, :reason, keyword_init: true)

    RISK_TIERS = %w[low medium high].freeze
    STP_RECOMMENDATIONS = %w[stp_eligible manual_review_required
                             siu_escalation_recommended].freeze
    RECOMMENDED_ACTIONS = %w[auto_approve route_to_adjuster refer_to_siu].freeze

    def self.call(claim)
      new(claim).call
    end

    def initialize(claim)
      @claim = claim
    end

    def call
      return fail_safe("fraud agent is not configured for this environment") unless Client.configured?

      payload = Client.evaluate(@claim)
      errors = contract_errors(payload)
      return fail_safe("fraud agent response did not match the contract: #{errors.join('; ')}") if errors.any?

      persist(payload)
    rescue Client::InsufficientCredits => e
      # Never retried, never mistaken for a scoring failure: the operator has to
      # top the AI account up. The claim still fails safe to a human.
      fail_safe("fraud agent reported insufficient AI credits: #{e.message}")
    rescue Client::Error => e
      fail_safe(e.message)
    end

    private

    # The agent's output is untrusted input. The service validates it against
    # `ai/<slug>/schema.json`; the caller re-checks the fields it acts on so a
    # malformed reply can never move a claim.
    def contract_errors(payload)
      return [ "not a JSON object" ] unless payload.is_a?(Hash)

      errors = []
      score = payload["composite_score"]
      errors << "composite_score is not an integer 0..100" unless score.is_a?(Integer) && score.between?(0, 100)
      errors << "risk_tier is not a known tier" unless RISK_TIERS.include?(payload["risk_tier"].to_s)
      unless STP_RECOMMENDATIONS.include?(payload["stp_recommendation"].to_s)
        errors << "stp_recommendation is unknown"
      end
      unless RECOMMENDED_ACTIONS.include?(payload["recommended_action"].to_s)
        errors << "recommended_action is unknown"
      end
      errors << "explainability_flags is not an array" unless payload["explainability_flags"].is_a?(Array)
      errors
    end

    def persist(payload)
      score = payload["composite_score"].to_i
      assessment = FraudAssessment.create!(
        organization_id: @claim.organization_id,
        claim_id: @claim.id,
        fraud_score: score,
        risk_tier: payload["risk_tier"].presence || FraudAssessment.tier_for(score),
        anomaly_flags: payload["explainability_flags"] || [],
        assessment_details_json: payload,
        feature_contributions: payload["feature_contributions"] || {},
        stp_recommendation: payload["stp_recommendation"],
        recommended_action: payload["recommended_action"],
        evaluation_summary: payload["evaluation_summary"],
        agent_status: "completed"
      )

      @claim.update_columns(
        fraud_score: score,
        risk_tier: assessment.risk_tier,
        fraud_agent_failed: false
      )

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        action: "fraud_assessment_completed",
        category: "stp",
        target_object: "FraudAssessment##{assessment.id}",
        severity: assessment.risk_tier == "high" ? "warning" : "info",
        metadata: { "fraud_score" => score, "agent_status" => "completed" }
      )

      assessment
    end

    # Fail safe: the claim is routed to a human with the failure recorded. No
    # score is written, because nothing measured one.
    def fail_safe(reason)
      @claim.update_columns(fraud_agent_failed: true, status: "manual_review")

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        action: "fraud_agent_failed",
        category: "stp",
        target_object: "Claim##{@claim.id}",
        severity: "critical",
        metadata: { "reason" => reason }
      )

      Failure.new(claim: @claim, reason: reason)
    end
  end
end
