# frozen_string_literal: true

class InsurancePolicyPolicy < Rhino::ResourcePolicy
  self.resource_slug = "insurance_policies"

  # AC-110: the policyholder role is granted `insurance_policies.update` so the
  # intake flow can store a payment method and a preferred shop, but only on the
  # policyholder's own policy. Staff keep the plain permission check.
  def update?
    super && owns_record?
  end

  def permitted_attributes_for_show(user)
    return [ "*" ] if has_role?(user, "policyholder") || has_role?(user, "claims_manager")
    return [
        "id",
        "policy_number",
        "vehicle_vin",
        "vehicle_make_model_year",
        "coverage_limit",
        "deductible",
        "comprehensive_deductible",
        "medpay_limit",
        "status",
        "effective_date",
        "expiration_date"
      ] if has_role?(user, "adjuster")
    []
  end
def hidden_attributes_for_show(user)
  []
end
  def permitted_attributes_for_create(user)
    return [
        "user_id",
        "policy_number",
        "vehicle_vin",
        "vehicle_make_model_year",
        "coverage_limit",
        "deductible",
        "comprehensive_deductible",
        "medpay_limit",
        "rental_coverage",
        "status",
        "effective_date",
        "expiration_date",
        "payment_method_type",
        "payment_method_label",
        "payment_method_expires",
        "payment_method_verified",
        "stp_consent",
        "repair_shop_id"
      ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [
        "payment_method_type",
        "payment_method_label",
        "payment_method_expires",
        "payment_method_verified",
        "stp_consent",
        "repair_shop_id"
      ] if has_role?(user, "policyholder")
    return [
        "user_id",
        "policy_number",
        "vehicle_vin",
        "vehicle_make_model_year",
        "coverage_limit",
        "deductible",
        "comprehensive_deductible",
        "medpay_limit",
        "rental_coverage",
        "status",
        "effective_date",
        "expiration_date",
        "payment_method_type",
        "payment_method_label",
        "payment_method_expires",
        "payment_method_verified",
        "stp_consent",
        "repair_shop_id"
      ] if has_role?(user, "claims_manager")
    []
  end

  private

  # A policyholder only ever owns the policies whose user_id is theirs.
  def owns_record?
    return true unless has_role?(user, "policyholder")

    record.respond_to?(:user_id) && user.present? && record.user_id == user.id
  end
end
