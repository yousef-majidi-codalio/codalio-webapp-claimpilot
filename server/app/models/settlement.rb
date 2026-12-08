# frozen_string_literal: true

class Settlement < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  PAYMENT_STATUSES = %w[pending completed failed held].freeze
  DISBURSEMENT_TYPES = %w[rtp ach direct_deposit check].freeze

  belongs_to :claim, class_name: "Claim"
  belongs_to :repair_shop, class_name: "RepairShop", optional: true

  rhino_filters :claim_id, :payment_status, :repair_shop_id, :disbursement_type
  rhino_sorts :approved_amount, :net_payout, :processed_at, :created_at
  rhino_fields :id, :claim_id, :approved_amount, :deductible_applied, :net_payout,
               :payment_method, :payment_status, :processed_at, :repair_shop_id,
               :disbursement_type, :disbursement_reference, :deductible_charge_reference,
               :work_order_number, :created_at
  rhino_includes :claim, :repair_shop

  validates :approved_amount, presence: true,
                              numericality: { greater_than_or_equal_to: 0 }
  validates :deductible_applied, :net_payout,
            numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
  validates :payment_status, inclusion: { in: PAYMENT_STATUSES }, allow_nil: true
  validates :disbursement_type, inclusion: { in: DISBURSEMENT_TYPES }, allow_nil: true

  before_validation :compute_net_payout

  def rhino_computed_attributes
    {
      "repair_shop" => repair_shop && {
        "id" => repair_shop.id,
        "name" => repair_shop.name,
        "partner_code" => repair_shop.partner_code
      }
    }
  end

  private

  def compute_net_payout
    return if approved_amount.blank?
    return if net_payout.present?

    computed = (approved_amount.to_d - deductible_applied.to_d).round(2)
    self.net_payout = computed.negative? ? 0.to_d : computed
  end
end
