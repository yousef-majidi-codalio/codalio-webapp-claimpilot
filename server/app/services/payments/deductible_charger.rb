# frozen_string_literal: true

module Payments
  # Charges the policy deductible against the payment method on file (Extra E9).
  #
  # Returns the gateway Result. The caller decides what a failure means: for an
  # auto-approval it holds the shop disbursement and leaves the claim needing a
  # payment-method update instead of approving it (AC-99, AC-118).
  class DeductibleCharger
    def self.call(settlement, claim: nil, user: nil)
      new(settlement, claim: claim, user: user).call
    end

    def initialize(settlement, claim: nil, user: nil)
      @settlement = settlement
      @claim = claim || settlement.claim
      @user = user
    end

    def call
      result = Gateway.charge(
        amount: @settlement.deductible_applied.to_d,
        policy: @claim.insurance_policy,
        claim: @claim,
        idempotency_key: "claim-#{@claim.id}-deductible"
      )

      record(result)
      result
    end

    private

    def record(result)
      if result.failed?
        @settlement.update_columns(payment_status: "failed", deductible_charge_reference: nil)
      else
        @settlement.update_columns(payment_status: "completed",
                                   deductible_charge_reference: result.reference)
      end

      Audit::Recorder.call(
        organization: @claim.organization,
        claim: @claim,
        user: @user,
        action: result.failed? ? "deductible_charge_failed" : "deductible_charged",
        category: "claim",
        target_object: "Settlement##{@settlement.id}",
        severity: result.failed? ? "warning" : "info",
        metadata: {
          "amount" => @settlement.deductible_applied.to_f,
          "reference" => result.reference,
          "gateway_mode" => result.mode,
          "message" => result.message
        }
      )
    end
  end
end
