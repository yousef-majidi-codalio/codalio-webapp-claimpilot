# frozen_string_literal: true

# Lifecycle hooks for the `:tenant` route group (see
# agents/rhino-rails/authentication.md — customize Rhino's built-in auth with an
# AuthHooks subclass, never with a replacement controller).
#
# `POST /api/auth/register` is Rhino's invitation-based registration: it creates
# the user row, then `OrganizationInvitation#accept!` writes the membership with
# the invited role. This hook runs after that succeeds and finishes the parts
# Rhino does not know about — the verified policyholder profile and the policy
# claim recorded on the invitation.
class TenantAuthHooks < Rhino::AuthHooks
  PROFILE_FIELDS = %w[first_name last_name date_of_birth phone_number city state postal_code].freeze

  def after_register(user, context = {})
    invitation = resolve_invitation(user, context)
    return if invitation.nil?

    profile = invitation.metadata || {}

    User.transaction do
      user.update!(profile_attributes(profile).merge(otp_verified_at: Time.current,
                                                     profile_completed: true))
      claim_policy!(invitation, user)
    end

    Audit::Recorder.call(
      organization: invitation.organization,
      user: user,
      action: "policyholder_registered",
      category: "authentication",
      target_object: "User##{user.id}",
      severity: "info",
      ip_address: context[:request]&.remote_ip,
      metadata: {
        "invitation_id" => invitation.id,
        "policy_number" => profile["policy_number"]
      }
    )
  rescue ActiveRecord::RecordInvalid => e
    Rails.logger.error("[ClaimPilot][after_register] #{e.message}")
    raise Rhino::AuthRejected.new("Registration could not be completed.", status: :unprocessable_entity)
  end

  private

  def resolve_invitation(user, context)
    token = context[:request]&.params&.[](:token)

    if token.present?
      invitation = OrganizationInvitation.find_by(token: token)
      return invitation if invitation
    end

    OrganizationInvitation.where(email: user.email, status: "accepted").order(:id).last
  end

  def profile_attributes(profile)
    attributes = {}

    PROFILE_FIELDS.each do |field|
      value = profile[field]
      attributes[field] = value if value.present?
    end

    attributes
  end

  # The claimed policy can only move to the registering account while it is
  # unclaimed; a concurrent registration that lost the race fails closed rather
  # than silently attaching the policy to the wrong identity.
  def claim_policy!(invitation, user)
    policy = invitation.claimed_policy
    return if policy.nil?

    policy.with_lock do
      if policy.user_id.present? && policy.user_id != user.id
        raise Rhino::AuthRejected.new("This policy has already been claimed.",
                                      status: :unprocessable_entity)
      end

      policy.update!(user_id: user.id) if policy.user_id.nil?
    end
  end
end
