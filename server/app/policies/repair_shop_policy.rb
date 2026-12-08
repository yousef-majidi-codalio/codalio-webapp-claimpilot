# frozen_string_literal: true

class RepairShopPolicy < Rhino::ResourcePolicy
  self.resource_slug = "repair_shops"

  def permitted_attributes_for_show(user)
    return [ "*" ] if has_role?(user, "policyholder") || has_role?(user, "claims_manager")
    return [
        "id",
        "name",
        "certification_number",
        "partner_code",
        "certification_status",
        "contact_name",
        "contact_email",
        "phone_number",
        "street_address",
        "city",
        "state",
        "postal_code",
        "rating",
        "review_count",
        "distance_miles",
        "next_bay_slot",
        "tags",
        "badges",
        "accepts_rtp",
        "hourly_labor_rate"
      ] if has_role?(user, "adjuster")
    []
  end
  def hidden_attributes_for_show(user)
    return [ "payout_account_token" ] if has_role?(user, "policyholder")
    []
  end
  def permitted_attributes_for_create(user)
    return [
        "name",
        "certification_number",
        "partner_code",
        "certification_status",
        "contact_name",
        "contact_email",
        "phone_number",
        "street_address",
        "city",
        "state",
        "postal_code",
        "payout_account_token",
        "rating",
        "review_count",
        "distance_miles",
        "next_bay_slot",
        "tags",
        "badges",
        "accepts_rtp",
        "hourly_labor_rate"
      ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [
        "name",
        "certification_number",
        "partner_code",
        "certification_status",
        "contact_name",
        "contact_email",
        "phone_number",
        "street_address",
        "city",
        "state",
        "postal_code",
        "payout_account_token",
        "rating",
        "review_count",
        "distance_miles",
        "next_bay_slot",
        "tags",
        "badges",
        "accepts_rtp",
        "hourly_labor_rate"
      ] if has_role?(user, "claims_manager")
    []
  end
end
