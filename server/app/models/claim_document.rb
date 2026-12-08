# frozen_string_literal: true

class ClaimDocument < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  ALLOWED_MEDIA_TYPES = %w[image/jpeg image/png application/pdf].freeze
  MAX_FILE_SIZE = 25 * 1024 * 1024
  MIN_PHOTO_WIDTH = 1024
  MIN_PHOTO_HEIGHT = 768
  FORMAT_ERROR = "File format not supported. Please upload JPG, PNG, or PDF files."
  SIZE_ERROR = "File is too large. Maximum size is 25MB per file."
  RESOLUTION_ERROR = "Damage photos must be at least 1024x768 pixels."

  EXTRACTION_STATUSES = %w[pending queued processing completed low_confidence vin_mismatch
                           unreadable phi_quarantined failed].freeze

  belongs_to :claim, class_name: "Claim"

  has_many :document_extractions, dependent: :destroy
  has_many :claim_line_items, dependent: :nullify

  rhino_filters :claim_id, :document_type, :file_name, :mime_type, :is_phi, :extraction_status,
                :uploaded_at
  rhino_sorts :claim_id, :document_type, :file_name, :file_size, :uploaded_at, :created_at
  rhino_fields :id, :claim_id, :document_type, :file_name, :file_url, :file_size, :mime_type,
               :is_phi, :extraction_status, :perceptual_hash, :exif_captured_at,
               :exif_latitude, :exif_longitude, :image_width, :image_height, :uploaded_at,
               :created_at
  rhino_includes :claim, :document_extractions
  # The OCR text and the PHI ciphertext never leave the server through the API.
  rhino_additional_hidden :extracted_text, :phi_payload_ciphertext

  validates :document_type, presence: true, length: { maximum: 255 }
  validates :file_name, length: { maximum: 255 }, allow_nil: true
  validates :extraction_status, inclusion: { in: EXTRACTION_STATUSES }, allow_nil: true
  validate :file_format_supported
  validate :file_size_within_limit
  validate :photo_resolution_sufficient

  before_validation :default_status
  after_create_commit :enqueue_extraction

  # PHI payloads are encrypted at rest with AES-256-GCM (Extra E12). The
  # plaintext is only produced through PhiVault for an unlocked request.
  def phi_payload=(plaintext)
    self.phi_payload_ciphertext = plaintext.present? ? PhiVault.encrypt(plaintext) : nil
  end

  def phi_payload
    return nil if phi_payload_ciphertext.blank?

    PhiVault.decrypt(phi_payload_ciphertext)
  end

  def photo?
    mime_type.to_s.start_with?("image/")
  end

  def estimate?
    document_type.to_s == "repair_estimate"
  end

  private

  def default_status
    self.extraction_status ||= "pending"
    self.uploaded_at ||= Time.current
  end

  def enqueue_extraction
    return if extracted_text.blank?

    DocumentExtractionJob.perform_later(id)
  end

  def file_format_supported
    return if mime_type.blank?
    return if ALLOWED_MEDIA_TYPES.include?(mime_type.to_s.downcase)

    errors.add(:mime_type, FORMAT_ERROR)
    errors.add(:base, FORMAT_ERROR)
  end

  def file_size_within_limit
    return if file_size.blank?
    return if file_size.to_i <= MAX_FILE_SIZE

    errors.add(:file_size, SIZE_ERROR)
  end

  def photo_resolution_sufficient
    return unless photo?
    return if image_width.blank? || image_height.blank?
    return if image_width.to_i >= MIN_PHOTO_WIDTH && image_height.to_i >= MIN_PHOTO_HEIGHT

    errors.add(:image_width, RESOLUTION_ERROR)
  end
end
