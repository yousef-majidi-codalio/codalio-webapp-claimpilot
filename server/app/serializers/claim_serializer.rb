# frozen_string_literal: true

# Flat response contract for the claim dossier / queue / status screens
# (Extra E20, AC-129). The imported JSX reads these keys directly, so they are
# emitted next to the camel-free column names rather than behind a wrapper.
class ClaimSerializer
  NESTED_SHOP_KEYS = %w[id name partner_code certification_number certification_status
                        city state postal_code phone_number accepts_rtp rating].freeze

  def self.call(claim, for_policyholder: false)
    payload = {
      "claim_number" => claim.claim_number,
      "claimant_name" => claim.claimant_name,
      "vehicle_description" => claim.vehicle_description,
      "vehicle_vin" => claim.vehicle_vin,
      "status" => claim.status,
      "status_label" => claim.status_label,
      "fraud_score" => claim.fraud_score,
      "risk_tier" => claim.risk_tier,
      "repair_shop" => repair_shop(claim),
      "locked_by_name" => claim.locked_by_name,
      "locked_by_email" => claim.locked_by_email,
      "lock_expires_at" => claim.lock_expires_at,
      "sla_due_at" => claim.sla_due_at,
      "is_locked" => claim.locked?
    }

    # Internal adjudication detail never reaches a policyholder payload.
    return payload if for_policyholder

    payload.merge(
      "stp_eligible" => claim.stp_eligible,
      "stp_disqualification_reason" => claim.stp_disqualification_reason,
      "fraud_agent_failed" => claim.fraud_agent_failed,
      "phi_present" => claim.phi_present,
      "assigned_adjuster_email" => claim.assigned_adjuster_email,
      "handoff_notes" => claim.handoff_notes
    )
  end

  def self.repair_shop(claim)
    shop = claim.repair_shop
    return nil if shop.nil?

    NESTED_SHOP_KEYS.each_with_object({}) do |key, memo|
      memo[key] = shop.public_send(key)
    end
  end
end
