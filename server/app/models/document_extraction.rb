# frozen_string_literal: true

class DocumentExtraction < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  STATUSES = %w[pending queued processing completed low_confidence vin_mismatch unreadable
                phi_quarantined failed].freeze

  belongs_to :claim_document, class_name: "ClaimDocument"

  rhino_filters :claim_document_id, :extracted_vin, :extraction_status
  rhino_sorts :parsed_at, :confidence_score, :created_at
  rhino_fields :id, :claim_document_id, :extracted_vin, :extracted_estimate_total,
               :confidence_score, :extraction_status, :line_item_count, :parsed_at, :created_at
  rhino_includes :claim_document
  rhino_additional_hidden :extracted_data_json

  validates :claim_document_id, presence: true
  validates :extraction_status, inclusion: { in: STATUSES }, allow_nil: true
  validates :confidence_score,
            numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 1 },
            allow_nil: true

  before_validation :default_status

  def low_confidence?
    extraction_status == "low_confidence"
  end

  private

  def default_status
    self.extraction_status ||= "pending"
  end
end
