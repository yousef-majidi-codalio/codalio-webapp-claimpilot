# frozen_string_literal: true

class InsurancePolicy < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  belongs_to :user, class_name: "User", optional: true
  belongs_to :repair_shop, class_name: "RepairShop", optional: true

  has_many :claims, dependent: :destroy

  rhino_filters :user_id, :policy_number, :vehicle_vin, :vehicle_make_model_year, :status,
                :effective_date, :expiration_date, :payment_method_type, :stp_consent,
                :repair_shop_id
  rhino_sorts :policy_number, :status, :effective_date, :expiration_date, :created_at
  rhino_fields :id, :user_id, :policy_number, :vehicle_vin, :vehicle_make_model_year,
               :coverage_limit, :deductible, :comprehensive_deductible, :medpay_limit,
               :rental_coverage, :status, :effective_date, :expiration_date,
               :payment_method_type, :payment_method_label, :payment_method_expires,
               :payment_method_verified, :stp_consent, :repair_shop_id, :created_at
  rhino_includes :user, :repair_shop
  rhino_search :policy_number, :vehicle_vin, :vehicle_make_model_year

  validates :policy_number, presence: true, length: { maximum: 255 }
  validates :effective_date, presence: true
  validates :expiration_date, presence: true
  validates :status, inclusion: { in: %w[active cancelled expired] }, allow_nil: true
  validates :deductible, :coverage_limit, :comprehensive_deductible, :medpay_limit,
            numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
  validate :expiration_after_effective

  # Coverage window + active status in one place: the claim validator and the
  # STP engine both depend on it.
  def covers?(date)
    return false if date.nil?
    return false unless status == "active"

    date >= effective_date && date <= expiration_date
  end

  # The payment instrument the deductible is charged against (Extra E9).
  def payment_method_on_file?
    payment_method_type.present? && payment_method_label.present?
  end

  private

  def expiration_after_effective
    return if effective_date.nil? || expiration_date.nil?
    return if expiration_date > effective_date

    errors.add(:expiration_date, "must be after the effective date")
  end
end
