# frozen_string_literal: true

module Settlements
  # Adjuster-driven approval (Extra E11, AC-105..AC-109): charges the deductible,
  # disburses the net balance to the certified shop and writes the ledger entry.
  class AdjusterApprove
    Result = Struct.new(:settlement, :charge, :disbursement_reference, keyword_init: true)

    def self.call(claim, approved_amount:, deductible_applied: nil, disbursement_type: nil,
                  user: nil, notes: nil)
      new(claim, approved_amount: approved_amount, deductible_applied: deductible_applied,
                 disbursement_type: disbursement_type, user: user, notes: notes).call
    end

    def initialize(claim, approved_amount:, deductible_applied: nil, disbursement_type: nil,
                   user: nil, notes: nil)
      @claim = claim
      @approved_amount = approved_amount.to_d
      @deductible = deductible_applied.presence&.to_d || claim.insurance_policy&.deductible.to_d || 0.to_d
      @disbursement_type = disbursement_type
      @user = user
      @notes = notes
    end

    def call
      settlement = @claim.settlements.create!(
        organization_id: @claim.organization_id,
        approved_amount: @approved_amount,
        deductible_applied: @deductible,
        repair_shop_id: @claim.repair_shop_id,
        payment_method: @claim.insurance_policy&.payment_method_type,
        disbursement_type: @disbursement_type.presence,
        payment_status: "pending"
      )

      charge = Payments::DeductibleCharger.call(settlement, claim: @claim, user: @user)
      reference = nil

      if charge.failed?
        settlement.update_columns(payment_status: "held")
      else
        reference = disburse(settlement)
      end

      settlement.update_columns(processed_at: Time.current)
      @claim.update_columns(
        approved_settlement_amount: @approved_amount,
        status: "approved",
        decided_at: Time.current,
        resolved_at: Time.current
      )

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        user: @user,
        action: "settlement_approved",
        category: "adjudication",
        target_object: "Claim##{@claim.id}",
        severity: "info",
        metadata: {
          "approved_amount" => @approved_amount.to_f,
          "deductible_applied" => @deductible.to_f,
          "net_payout" => settlement.reload.net_payout.to_f,
          "disbursement_reference" => reference,
          "gateway_mode" => charge.mode,
          "notes" => @notes
        }
      )

      Result.new(settlement: settlement, charge: charge, disbursement_reference: reference)
    end

    private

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
  end
end
