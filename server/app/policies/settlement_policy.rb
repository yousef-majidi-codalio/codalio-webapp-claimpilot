# frozen_string_literal: true

class SettlementPolicy < Rhino::ResourcePolicy
  self.resource_slug = "settlements"

  def permitted_attributes_for_show(user)
    return [ "*" ] if has_role?(user, "policyholder") || has_role?(user, "adjuster") || has_role?(user, "claims_manager")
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
    return [
        "approved_amount",
        "deductible_applied",
        "net_payout",
        "payment_method",
        "payment_status",
        "processed_at",
        "disbursement_type",
        "disbursement_reference",
        "deductible_charge_reference",
        "work_order_number"
      ] if has_role?(user, "adjuster")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
end
