# frozen_string_literal: true

class StpPolicyRulePolicy < Rhino::ResourcePolicy
  self.resource_slug = "stp_policy_rules"

  def permitted_attributes_for_show(user)
    return [
        "id",
        "rule_code",
        "rule_name",
        "max_claim_amount",
        "max_fraud_score",
        "allowed_claim_types",
        "is_active"
      ] if has_role?(user, "adjuster") || has_role?(user, "policyholder")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
def hidden_attributes_for_show(user)
  []
end
  def permitted_attributes_for_create(user)
    return [
        "user_id",
        "rule_code",
        "rule_name",
        "max_claim_amount",
        "max_fraud_score",
        "allowed_claim_types",
        "is_active",
        "requires_secondary_approval",
        "last_revised_by"
      ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [
        "user_id",
        "rule_code",
        "rule_name",
        "max_claim_amount",
        "max_fraud_score",
        "allowed_claim_types",
        "is_active",
        "requires_secondary_approval",
        "last_revised_by"
      ] if has_role?(user, "claims_manager")
    []
  end
end
