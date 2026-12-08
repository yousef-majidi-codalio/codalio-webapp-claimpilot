# frozen_string_literal: true

class FraudAssessmentPolicy < Rhino::ResourcePolicy
  self.resource_slug = "fraud_assessments"

  def permitted_attributes_for_show(user)
    return [
        "id",
        "claim_id",
        "fraud_score",
        "risk_tier",
        "anomaly_flags",
        "feature_contributions",
        "stp_recommendation",
        "evaluation_summary",
        "agent_status",
        "evaluated_at"
      ] if has_role?(user, "policyholder")
    return [ "*" ] if has_role?(user, "adjuster") || has_role?(user, "claims_manager")
    []
  end
def hidden_attributes_for_show(user)
  []
end
  def permitted_attributes_for_create(user)
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
end
