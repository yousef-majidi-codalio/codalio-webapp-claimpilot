# frozen_string_literal: true

module Settlements
  # Straight-through auto-approval settlement (Extra E8/E9, AC-98/AC-99).
  #
  # Order of operations:
  #   1. create the settlement for the approved amount
  #   2. charge the policy deductible
  #   3. only when the charge succeeded: disburse the net balance to the shop
  #      and set the claim to `auto_approved`
  # A failed charge holds the disbursement and parks the claim in `under_review`
  # so the policyholder can update the payment method and retry.
  class AutoApprove
    Result = Struct.new(:settlement, :charge, :disbursement_reference, :approved, keyword_init: true)

    def self.call(claim, user: nil)
      new(claim, user: user).call
    end

    def initialize(claim, user: nil)
      @claim = claim
      @user = user
    end

    def call
      approved_amount = approved_amount_for
      settlement = @claim.settlements.create!(
        organization_id: @claim.organization_id,
        approved_amount: approved_amount,
        deductible_applied: deductible,
        repair_shop_id: @claim.repair_shop_id,
        payment_method: @claim.insurance_policy&.payment_method_type,
        payment_status: "pending"
      )

      charge = Payments::DeductibleCharger.call(settlement, claim: @claim, user: @user)

      if charge.failed?
        hold(settlement, charge)
        return Result.new(settlement: settlement, charge: charge, disbursement_reference: nil,
                          approved: false)
      end

      reference = disburse(settlement)
      finalize(settlement, approved_amount)

      Result.new(settlement: settlement, charge: charge, disbursement_reference: reference,
                 approved: true)
    end

    private

    def approved_amount_for
      total = @claim.total_claimed_amount.to_d
      total = @claim.total_line_item_amount if total.zero?
      total
    end

    def deductible
      policy = @claim.insurance_policy
      return @claim.deductible_amount.to_d if policy.nil? || policy.deductible.blank?

      policy.deductible.to_d
    end

    def hold(settlement, charge)
      @claim.update_columns(status: "under_review",
                            stp_disqualification_reason: "deductible_charge_failed")

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        user: @user,
        action: "disbursement_held",
        category: "claim",
        target_object: "Settlement##{settlement.id}",
        severity: "warning",
        metadata: { "reason" => charge.message, "gateway_mode" => charge.mode }
      )
    end

    def disburse(settlement)
      return nil if settlement.repair_shop.nil?

      Settlements::Disbursement.call(settlement)
    rescue ArgumentError => e
      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        user: @user,
        action: "disbursement_blocked",
        category: "claim",
        target_object: "Settlement##{settlement.id}",
        severity: "warning",
        metadata: { "reason" => e.message }
      )
      nil
    end

    def finalize(settlement, approved_amount)
      settlement.update_columns(processed_at: Time.current)
      @claim.update_columns(
        status: "auto_approved",
        stp_eligible: true,
        approved_settlement_amount: approved_amount,
        decided_at: Time.current,
        resolved_at: Time.current,
        stp_disqualification_reason: nil
      )

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        user: @user,
        action: "stp_auto_approved",
        category: "stp",
        target_object: "Claim##{@claim.id}",
        severity: "info",
        metadata: {
          "approved_amount" => approved_amount.to_f,
          "deductible" => settlement.deductible_applied.to_f,
          "net_payout" => settlement.net_payout.to_f,
          "disbursement_reference" => settlement.disbursement_reference
        }
      )
    end
  end
end
