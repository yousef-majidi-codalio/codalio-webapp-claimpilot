# frozen_string_literal: true

class Claim < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  # Status vocabulary the UI renders (AC-97, AC-101, AC-103..AC-109).
  STATUSES = %w[
    draft submitted processing auto_approved manual_review under_review
    siu_referred risk_cleared approved counter_offered denied closed
  ].freeze

  STATUS_LABELS = {
    "draft" => "Draft",
    "submitted" => "Submitted",
    "processing" => "Processing",
    "auto_approved" => "Approved - Auto STP",
    "manual_review" => "Manual Review",
    "under_review" => "Under Review",
    "siu_referred" => "Referred to SIU",
    "risk_cleared" => "Risk Cleared",
    "approved" => "Approved",
    "counter_offered" => "Counter Offer",
    "denied" => "Denied",
    "closed" => "Closed"
  }.freeze

  AWAITING_REVIEW = %w[manual_review under_review].freeze
  DECIDED = %w[auto_approved approved counter_offered denied siu_referred risk_cleared closed].freeze

  belongs_to :insurance_policy, class_name: "InsurancePolicy"
  belongs_to :user, class_name: "User", optional: true
  belongs_to :repair_shop, class_name: "RepairShop", optional: true

  has_many :claim_documents, dependent: :destroy
  has_many :claim_line_items, dependent: :destroy
  has_many :fraud_assessments, dependent: :destroy
  has_many :settlements, dependent: :destroy
  has_many :audit_logs, dependent: :nullify

  rhino_filters :insurance_policy_id, :user_id, :claim_number, :claimant_name, :vehicle_vin,
                :incident_date, :safety_status, :incident_type, :claim_type, :damage_category,
                :status, :total_claimed_amount, :stp_eligible, :stp_disqualification_reason,
                :fraud_score, :risk_tier, :fraud_agent_failed, :phi_present,
                :assigned_adjuster_email, :repair_shop_id, :locked_by_email, :locked_by_name,
                :lock_expires_at, :denial_reason_code, :disposition, :sla_due_at, :submitted_at
  rhino_sorts :claim_number, :claimant_name, :incident_date, :status, :total_claimed_amount,
              :fraud_score, :sla_due_at, :created_at
  rhino_fields :id, :insurance_policy_id, :user_id, :claim_number, :claimant_name,
               :vehicle_description, :vehicle_vin, :incident_date, :incident_time,
               :safety_status, :incident_type, :claim_type, :damage_category, :incident_location,
               :incident_latitude, :incident_longitude, :incident_description, :is_drivable,
               :status, :total_claimed_amount, :approved_settlement_amount, :deductible_amount,
               :stp_eligible, :stp_disqualification_reason, :fraud_score, :risk_tier,
               :fraud_agent_failed, :phi_present, :assigned_adjuster_email, :repair_shop_id,
               :locked_by_email, :locked_by_name, :locked_at, :lock_expires_at, :handoff_notes,
               :adjuster_notes, :denial_reason_code, :disposition, :sla_due_at, :submitted_at,
               :decided_at, :resolved_at, :created_at
  rhino_includes :insurance_policy, :user, :repair_shop, :claim_documents, :claim_line_items
  rhino_search :claim_number, :claimant_name, :vehicle_vin, :incident_location, :incident_description

  validates :insurance_policy_id, presence: true
  validates :incident_date, presence: true
  validates :incident_location, presence: true, length: { maximum: 255 }
  validates :incident_description, presence: true
  validates :status, inclusion: { in: STATUSES }, allow_nil: true
  validates :fraud_score,
            numericality: { only_integer: true, greater_than_or_equal_to: 0,
                            less_than_or_equal_to: 100 }, allow_nil: true
  validates :risk_tier, inclusion: { in: %w[low medium high] }, allow_nil: true
  validate :incident_within_policy_period

  before_validation :apply_policy_defaults, on: :create
  after_create :assign_claim_number

  scope :awaiting_review, -> { where(status: AWAITING_REVIEW) }
  scope :unassigned, -> { where(locked_by_email: nil) }

  # A claim lock is only live while it is held AND unexpired (Extra E10).
  def locked?
    locked_by_email.present? && !lock_expired?
  end

  def lock_expired?
    lock_expires_at.present? && lock_expires_at <= Time.current
  end

  def decided?
    DECIDED.include?(status)
  end

  def status_label
    STATUS_LABELS.fetch(status, status)
  end

  def total_line_item_amount
    claim_line_items.sum { |item| item.amount.to_d }
  end

  # Flat keys the imported screens read (AC-129). +repair_shop+ is emitted
  # nested because the list/show contracts read +claim.repair_shop.name+.
  def rhino_computed_attributes
    {
      "status_label" => status_label,
      "repair_shop" => repair_shop && {
        "id" => repair_shop.id,
        "name" => repair_shop.name,
        "partner_code" => repair_shop.partner_code,
        "certification_status" => repair_shop.certification_status,
        "accepts_rtp" => repair_shop.accepts_rtp
      }
    }
  end

  private

  # The backend owns identity: user, claimant and vehicle always come from the
  # policy being claimed against (Extra E4).
  def apply_policy_defaults
    policy = insurance_policy
    return if policy.nil?

    self.user_id ||= policy.user_id
    self.claimant_name ||= policy.user&.full_name
    self.vehicle_description ||= policy.vehicle_make_model_year
    self.vehicle_vin ||= policy.vehicle_vin
    self.deductible_amount ||= policy.deductible
    self.status = "draft" if status.blank?
  end

  def assign_claim_number
    update_column(:claim_number, format("CP-%05d", id)) if claim_number.blank?
  end

  def incident_within_policy_period
    return if incident_date.nil?

    policy = insurance_policy
    return if policy.nil?

    return if policy.covers?(incident_date)

    errors.add(:incident_date,
               "must fall inside the active policy period " \
               "(#{policy.effective_date} to #{policy.expiration_date})")
  end
end
