# frozen_string_literal: true

module Settlements
  # Builds the disbursement reference and validates the shop can receive money
  # (AC-106). No funds move here — the reference identifies the instruction.
  class Disbursement
    def self.call(settlement, shop: nil)
      new(settlement, shop: shop).call
    end

    def initialize(settlement, shop: nil)
      @settlement = settlement
      @shop = shop || settlement.repair_shop
    end

    def call
      raise ArgumentError, "A certified partner repair shop is required for direct disbursement." if @shop.nil?

      unless @shop.disbursement_ready?
        raise ArgumentError,
              "#{@shop.name} cannot receive a direct disbursement " \
              "(certification: #{@shop.certification_status}, " \
              "RTP: #{@shop.accepts_rtp ? 'yes' : 'no'})."
      end

      type = @shop.accepts_rtp ? "rtp" : "ach"
      reference = "SANDBOX-#{type.upcase}-#{@settlement.claim_id}-#{SecureRandom.hex(4).upcase}"

      @settlement.update_columns(
        disbursement_type: type,
        disbursement_reference: reference,
        work_order_number: @settlement.work_order_number.presence ||
                           format("WO-%05d-%04d", @settlement.claim_id, SecureRandom.random_number(10_000)),
        repair_shop_id: @shop.id
      )

      reference
    end
  end
end
