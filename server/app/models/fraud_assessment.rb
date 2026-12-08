# frozen_string_literal: true

class FraudAssessment < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  RISK_TIERS = %w[low medium high].freeze
  AGENT_STATUSES = %w[completed failed timeout].freeze

  belongs_to :claim, class_name: "Claim"

  rhino_filters :claim_id, :fraud_score, :risk_tier, :stp_recommendation, :agent_status
  rhino_sorts :fraud_score, :evaluated_at, :created_at
  rhino_fields :id, :claim_id, :fraud_score, :risk_tier, :anomaly_flags, :feature_contributions,
               :stp_recommendation, :recommended_action, :evaluation_summary, :agent_status,
               :evaluated_at, :created_at
  rhino_includes :claim

  validates :fraud_score, presence: true,
                          numericality: { only_integer: true, greater_than_or_equal_to: 0,
                                          less_than_or_equal_to: 100 }
  validates :risk_tier, presence: true, inclusion: { in: RISK_TIERS }
  validates :agent_status, inclusion: { in: AGENT_STATUSES }, allow_nil: true

  before_validation :assign_tier_and_status
  before_validation :default_evaluated_at

  def self.tier_for(score)
    score = score.to_i
    return "high" if score >= 70
    return "medium" if score >= 30

    "low"
  end

  private

  def assign_tier_and_status
    self.risk_tier = self.class.tier_for(fraud_score) if fraud_score.present?
    self.agent_status ||= "completed"
  end

  def default_evaluated_at
    self.evaluated_at ||= Time.current
  end
end
