# frozen_string_literal: true

# A time-boxed HIPAA reveal grant for one adjuster on one claim (Extra E12).
#
# Issued by POST /api/:organization/claims/:id/phi_unlock after the adjuster
# supplies a justification and an MFA code; revoked by phi_lock or on expiry.
# The grant is the ONLY thing that lets the workbench read decrypted PHI.
class PhiAccessGrant < ApplicationRecord
  GRANT_MINUTES = 15
  MFA_LENGTH = 6

  belongs_to :organization
  belongs_to :claim
  belongs_to :user

  validates :justification, presence: true, length: { minimum: 10, maximum: 500 }
  validates :expires_at, presence: true
  validates :user_id, uniqueness: { scope: :claim_id }

  scope :active, -> { where("expires_at > ?", Time.current) }

  # Issues (or replaces) the grant for this user/claim pair.
  def self.issue!(claim:, user:, justification:, mfa_code:)
    grant = find_or_initialize_by(claim_id: claim.id, user_id: user.id)
    grant.organization_id = claim.organization_id
    grant.justification = justification
    grant.mfa_code_digest = Digest::SHA256.hexdigest(mfa_code.to_s)
    grant.expires_at = Time.current + GRANT_MINUTES.minutes
    grant.save!
    grant
  end

  def self.active_for(claim:, user:)
    return nil if claim.nil? || user.nil?

    active.find_by(claim_id: claim.id, user_id: user.id)
  end

  def self.revoke!(claim:, user:)
    where(claim_id: claim.id, user_id: user.id).delete_all
  end

  def active?
    expires_at.present? && expires_at > Time.current
  end

  def expires_in_seconds
    [ (expires_at - Time.current).to_i, 0 ].max
  end
end
