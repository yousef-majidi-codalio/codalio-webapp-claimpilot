# frozen_string_literal: true

class StpPolicyRule < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  SYSTEM_MAX_CLAIM_AMOUNT = 5_000
  DUAL_CONTROL_THRESHOLD = 2_500
  DEFAULT_MAX_FRAUD_SCORE = 29

  belongs_to :user, class_name: "User", optional: true

  rhino_filters :rule_code, :rule_name, :max_claim_amount, :max_fraud_score, :is_active,
                :requires_secondary_approval
  rhino_sorts :rule_code, :rule_name, :max_claim_amount, :max_fraud_score, :created_at
  rhino_fields :id, :user_id, :rule_code, :rule_name, :max_claim_amount, :max_fraud_score,
               :allowed_claim_types, :is_active, :requires_secondary_approval, :last_revised_by,
               :created_at
  rhino_includes :user
  rhino_search :rule_code, :rule_name

  validates :rule_code, presence: true, length: { maximum: 255 }
  validates :rule_name, presence: true, length: { maximum: 255 }
  validates :max_claim_amount,
            presence: true,
            numericality: { greater_than: 0, less_than_or_equal_to: SYSTEM_MAX_CLAIM_AMOUNT }
  validates :max_fraud_score,
            presence: true,
            numericality: { only_integer: true, greater_than_or_equal_to: 0,
                            less_than_or_equal_to: 100 }
  validates :rule_code, uniqueness: { scope: :organization_id }

  before_validation :apply_defaults

  # A rule matches a claim when the amount is inside its cap, the fraud score is
  # under its tolerance and the claim type is allowed (Extra E8 / E15).
  def matches?(claim)
    return false unless is_active
    return false if claim.total_claimed_amount.to_d > max_claim_amount.to_d
    return false if claim.fraud_score.present? && claim.fraud_score > max_fraud_score
    return true if allowed_claim_types.blank? || Array(allowed_claim_types).empty?

    types = Array(allowed_claim_types).map(&:to_s)
    types.include?(claim.claim_type.to_s) || types.include?(claim.damage_category.to_s)
  end

  def dual_control_required?
    requires_secondary_approval? || max_claim_amount.to_d > DUAL_CONTROL_THRESHOLD
  end

  private

  def apply_defaults
    self.max_fraud_score ||= DEFAULT_MAX_FRAUD_SCORE
    self.is_active = true if is_active.nil?
    return if max_claim_amount.blank?

    self.requires_secondary_approval = true if max_claim_amount.to_d > DUAL_CONTROL_THRESHOLD
  end
end
