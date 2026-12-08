# frozen_string_literal: true

class ClaimPolicy < Rhino::ResourcePolicy
  self.resource_slug = "claims"

  # AC-110: the policyholder role holds `claims.update` for the intake flow, so
  # ownership has to be enforced here — a policyholder may only edit their own
  # claim. Adjusters and managers pass on the permission layer alone.
  def update?
    super && owns_record?
  end

  def permitted_attributes_for_show(user)
    return [ "*" ] if has_role?(user, "policyholder") || has_role?(user, "adjuster") || has_role?(user, "claims_manager")
    []
  end
  def hidden_attributes_for_show(user)
    return [
        "handoff_notes",
        "adjuster_notes",
        "denial_reason_code",
        "locked_by_email",
        "locked_by_name",
        "locked_at",
        "lock_expires_at"
      ] if has_role?(user, "policyholder")
    []
  end
  def permitted_attributes_for_create(user)
    return [
        "insurance_policy_id",
        "incident_date",
        "incident_time",
        "safety_status",
        "incident_type",
        "claim_type",
        "damage_category",
        "incident_location",
        "incident_latitude",
        "incident_longitude",
        "incident_description",
        "is_drivable",
        "vehicle_description",
        "vehicle_vin",
        "total_claimed_amount",
        "deductible_amount",
        "repair_shop_id"
      ] if has_role?(user, "policyholder")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [
        "insurance_policy_id",
        "incident_date",
        "incident_time",
        "safety_status",
        "incident_type",
        "claim_type",
        "damage_category",
        "incident_location",
        "incident_latitude",
        "incident_longitude",
        "incident_description",
        "is_drivable",
        "vehicle_description",
        "vehicle_vin",
        "total_claimed_amount",
        "deductible_amount",
        "repair_shop_id"
      ] if has_role?(user, "policyholder")
    return [
        "status",
        "stp_eligible",
        "stp_disqualification_reason",
        "assigned_adjuster_email",
        "repair_shop_id",
        "locked_by_email",
        "locked_by_name",
        "locked_at",
        "lock_expires_at",
        "handoff_notes",
        "adjuster_notes",
        "denial_reason_code",
        "disposition",
        "approved_settlement_amount",
        "total_claimed_amount",
        "fraud_score",
        "risk_tier",
        "phi_present",
        "sla_due_at",
        "decided_at",
        "resolved_at"
      ] if has_role?(user, "adjuster")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end

  private

  # A policyholder only ever owns the claims filed under their own user_id.
  def owns_record?
    return true unless has_role?(user, "policyholder")

    record.respond_to?(:user_id) && user.present? && record.user_id == user.id
  end
end
