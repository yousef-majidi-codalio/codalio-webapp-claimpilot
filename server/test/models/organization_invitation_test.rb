# frozen_string_literal: true

require "test_helper"

# AC-111 / AC-136: the invitation the onboarding flow issues is a real Rhino
# invitation record — pending, role-carrying, tenant-scoped and unguessable —
# and it carries the verified policy so the after_register hook can claim it.
class OrganizationInvitationTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @policy = build_policy(organization: @organization, user: nil)
    @role = build_role("policyholder")
    @email = "new-member-#{SecureRandom.hex(3)}@example.com"
  end

  def issue(metadata = { "insurance_policy_id" => @policy.id })
    OrganizationInvitation.issue_for!(organization: @organization, email: @email,
                                      role: @role, metadata: metadata)
  end

  test "a self-service invitation is pending, tenant-scoped and unguessable" do
    invitation = issue

    assert_equal "pending", invitation.status
    assert_equal "policyholder", invitation.role.slug
    assert_equal @organization.id, invitation.organization_id
    assert_equal "tenant", invitation.route_group
    assert_nil invitation.invited_by_id, "self-service invitations have no inviter"
    assert_operator invitation.token.length, :>=, 32
    assert invitation.expires_at > Time.current
  end

  test "the verified policy travels on the invitation metadata" do
    invitation = issue

    assert_equal @policy, invitation.claimed_policy
    assert_equal @policy.id, invitation.metadata["insurance_policy_id"]
  end

  test "issuing twice for the same address reuses the pending invitation" do
    first = issue
    second = issue({ "insurance_policy_id" => @policy.id, "full_name" => "Jamie Rivers" })

    assert_equal first.id, second.id
    assert_equal 1, OrganizationInvitation.where(email: @email).count
    assert_equal "Jamie Rivers", second.reload.metadata["full_name"]
  end

  test "an accepted invitation is never reused as a pending one" do
    invitation = issue
    user = build_user(email: @email)
    invitation.accept!(user)

    fresh = OrganizationInvitation.issue_for!(organization: @organization, email: @email,
                                              role: @role, metadata: {})

    assert_not_equal invitation.id, fresh.id
    assert_equal "pending", fresh.status
  end
end
