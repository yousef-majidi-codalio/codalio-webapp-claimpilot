# frozen_string_literal: true

# The application's invitation record — a Rhino invitation with the two things
# this product needs on top of it:
#
#   * a token generated before validation (Rhino's base class generates it in a
#     before_create callback, which runs after the presence validation),
#   * `issue_for!`, the single place a self-service invitation is built for a
#     verified policyholder.
#
# Registration itself stays Rhino's: `POST /api/auth/register` looks the
# invitation up by token (through Rhino::OrganizationInvitation, same table),
# creates the user and calls `accept!` to write the membership with the invited
# role. TenantAuthHooks#after_register then finishes the profile and claims the
# policy recorded in `metadata`.
class OrganizationInvitation < Rhino::OrganizationInvitation
  before_validation :ensure_token, on: :create

  # Creates (or refreshes) the pending invitation for an address. Re-issuing for
  # the same address must not leave two usable credentials behind, so the
  # existing pending row is reused and its expiry window refreshed.
  def self.issue_for!(organization:, email:, role:, metadata: {})
    normalized_email = email.to_s.strip.downcase
    invitation = pending.where(organization_id: organization.id, email: normalized_email)
                        .order(:id).last

    invitation ||= new(organization: organization, email: normalized_email, role: role,
                       status: "pending", route_group: "tenant")

    invitation.role = role
    invitation.route_group = "tenant"
    invitation.status = "pending"
    invitation.metadata = (invitation.metadata || {}).merge(metadata)
    invitation.expires_at = (Rhino.config.invitations[:expires_days] || 7).days.from_now
    invitation.save!
    invitation
  end

  # The verified policy this invitation is allowed to claim, scoped to the
  # invitation's own organization so a leaked id cannot cross tenants.
  def claimed_policy
    policy_id = (metadata || {})["insurance_policy_id"]
    return nil if policy_id.blank?

    InsurancePolicy.find_by(id: policy_id, organization_id: organization_id)
  end

  private

  def ensure_token
    self.token ||= SecureRandom.hex(32)
  end
end
