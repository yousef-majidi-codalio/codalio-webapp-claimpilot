# frozen_string_literal: true

# A 6-digit one-time passcode challenge (Extra E2, AC-28/AC-111).
#
# The code is never stored in clear: only its SHA-256 digest is persisted. In
# this environment no SMTP transport is configured, so delivery is recorded as
# `logged` and the code is written to the Rails log — the response tells the
# caller exactly which delivery mode was used instead of pretending to email.
class OtpChallenge < ApplicationRecord
  CODE_LENGTH = 6
  TTL = 10.minutes
  MAX_ATTEMPTS = 5

  belongs_to :organization
  belongs_to :insurance_policy

  attr_reader :plain_code

  validates :email, presence: true
  validates :code_digest, presence: true
  validates :expires_at, presence: true

  scope :live, -> { where(consumed_at: nil).where("expires_at > ?", Time.current) }

  def self.issue!(email:, organization:, insurance_policy:)
    code = format("%0#{CODE_LENGTH}d", SecureRandom.random_number(10**CODE_LENGTH))
    challenge = create!(
      email: email.to_s.strip.downcase,
      code_digest: digest(code),
      organization: organization,
      insurance_policy: insurance_policy,
      expires_at: Time.current + TTL
    )
    challenge.instance_variable_set(:@plain_code, code)
    Rails.logger.info("[ClaimPilot][OTP] #{challenge.email} -> #{code} (delivery: logged)")
    challenge
  end

  def self.digest(code)
    Digest::SHA256.hexdigest(code.to_s)
  end

  def delivery_mode
    "logged"
  end

  def expired?
    expires_at <= Time.current
  end

  def consumed?
    consumed_at.present?
  end

  # Verifies in one atomic step so two concurrent verifications cannot both win.
  def verify!(code)
    with_lock do
      return :consumed if consumed?
      return :expired if expired?
      return :locked_out if attempts >= MAX_ATTEMPTS

      unless self.class.digest(code) == code_digest
        increment!(:attempts)
        return :invalid
      end

      update!(consumed_at: Time.current)
      :ok
    end
  end

  def self.latest_for(email)
    # Deliberately not filtered by expiry: an expired challenge must answer
    # "expired" rather than pretend no verification is pending.
    where(email: email.to_s.strip.downcase, consumed_at: nil).order(:id).last
  end
end
