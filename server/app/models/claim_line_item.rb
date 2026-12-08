# frozen_string_literal: true

class ClaimLineItem < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  CATEGORIES = %w[parts labor paint_materials sublet miscellaneous].freeze
  PART_TYPES = %w[oem aftermarket reconditioned used not_applicable].freeze

  belongs_to :claim, class_name: "Claim"
  belongs_to :claim_document, class_name: "ClaimDocument", optional: true

  rhino_filters :claim_id, :claim_document_id, :line_number, :category, :description,
                :part_number, :part_type, :verified
  rhino_sorts :line_number, :category, :amount, :benchmark_amount, :variance_percent, :created_at
  rhino_fields :id, :claim_id, :claim_document_id, :line_number, :category, :description,
               :part_number, :part_type, :quantity_label, :part_cost, :labor_hours, :labor_rate,
               :labor_cost, :paint_materials_cost, :sales_tax, :amount, :benchmark_amount,
               :variance_percent, :confidence_score, :verified, :created_at
  rhino_includes :claim, :claim_document
  rhino_search :description, :part_number

  validates :claim_id, presence: true
  validates :category, presence: true, inclusion: { in: CATEGORIES }, allow_nil: true
  validates :part_type, inclusion: { in: PART_TYPES }, allow_nil: true
  validates :part_cost, :labor_hours, :labor_rate, :labor_cost, :paint_materials_cost,
            :sales_tax, :amount, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
  validates :confidence_score,
            numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 1 },
            allow_nil: true

  before_validation :recalculate_totals
  after_update :audit_override

  private

  # Live recalculation: labor cost is hours x rate, and the line amount is the
  # sum of parts, labor, paint/materials and tax (AC-43).
  def recalculate_totals
    if labor_hours.present? && labor_rate.present?
      self.labor_cost = (labor_hours.to_d * labor_rate.to_d).round(2)
    end

    components = [ part_cost, labor_cost, paint_materials_cost, sales_tax ].compact
    self.amount = components.sum(0.to_d).round(2) if components.any?

    return unless benchmark_amount.present? && benchmark_amount.to_d.nonzero? && amount.present?

    self.variance_percent =
      (((amount.to_d - benchmark_amount.to_d) / benchmark_amount.to_d) * 100).round(2)
  end

  # Every manual override of an extracted field is written to the immutable
  # audit ledger with previous value, new value, actor and timestamp (AC-44).
  def audit_override
    changes = saved_changes.reject { |k, _| %w[updated_at created_at].include?(k) }
    return if changes.empty? || claim.nil?

    Audit::Recorder.call(
      organization: organization,
      claim: claim,
      user: Rhino.context.user,
      action: "line_item_overridden",
      category: "adjudication",
      target_object: "ClaimLineItem##{id}",
      severity: "warning",
      metadata: {
        "previous_values" => changes.transform_values(&:first),
        "updated_values" => changes.transform_values(&:last)
      }
    )
  end
end
