# frozen_string_literal: true

class AuditLog < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  CATEGORIES = %w[authentication phi_access claim adjudication stp rules audit].freeze
  SEVERITIES = %w[info warning critical].freeze

  belongs_to :claim, class_name: "Claim", optional: true
  belongs_to :user, class_name: "User", optional: true

  rhino_filters :claim_id, :user_id, :action, :category, :phi_accessed, :severity, :timestamp
  rhino_sorts :timestamp, :severity, :category, :created_at
  rhino_fields :id, :claim_id, :user_id, :action, :category, :target_object, :justification,
               :phi_accessed, :ip_address, :severity, :record_hash, :timestamp,
               :metadata_json, :created_at
  rhino_includes :claim, :user
  rhino_search :action, :category, :target_object, :justification, :record_hash

  validates :action, presence: true, length: { maximum: 255 }
  validates :category, inclusion: { in: CATEGORIES }, allow_nil: true
  validates :severity, inclusion: { in: SEVERITIES }, allow_nil: true
  validates :timestamp, presence: true
  validates :record_hash, uniqueness: true, allow_nil: true

  before_validation :apply_defaults
  before_create :assign_record_hash

  # Append-only: an existing row can never be rewritten.
  def readonly?
    persisted?
  end

  def destroy
    raise ActiveRecord::ReadOnlyRecord, "Audit log entries cannot be deleted."
  end

  def rhino_computed_attributes
    {
      "user" => user && { "id" => user.id, "name" => user.full_name, "email" => user.email }
    }
  end

  # The chain link: SHA-256 over the previous row's hash plus this row's payload.
  def self.hash_for(previous_hash, payload)
    Digest::SHA256.hexdigest("#{previous_hash}:#{payload}")
  end

  private

  def apply_defaults
    self.timestamp ||= Time.current
    self.category ||= "claim"
    self.severity ||= "info"
    self.phi_accessed = false if phi_accessed.nil?
  end

  def assign_record_hash
    return if record_hash.present?

    previous = self.class.where(organization_id: organization_id).order(:id).last&.record_hash
    payload = [ action, category, target_object, claim_id, user_id, severity, timestamp.to_f ].join("|")
    self.record_hash = self.class.hash_for(previous, payload)
  end
end
