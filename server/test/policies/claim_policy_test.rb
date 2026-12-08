# frozen_string_literal: true

require "test_helper"

# AC-1/AC-40/AC-103/AC-110: the policy layer gates every role and scopes rows.
class ClaimPolicyTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @policyholder = build_user(name: "Alex Rivera")
    @other_policyholder = build_user(name: "Dana Okafor")
    @adjuster = build_user(name: "Brenda Vance")
    @manager = build_user(name: "Marcus Chen")

    add_membership(@policyholder, @organization, "policyholder")
    add_membership(@other_policyholder, @organization, "policyholder")
    add_membership(@adjuster, @organization, "adjuster")
    add_membership(@manager, @organization, "claims_manager")

    policy = build_policy(organization: @organization, user: @policyholder)
    @claim = build_claim(organization: @organization, policy: policy, user: @policyholder)
  end

  test "a policyholder can create and update their own claim" do
    with_tenant(user: @policyholder, organization: @organization) do
      policy = ClaimPolicy.new(@policyholder, @claim)

      assert policy.create?
      assert policy.update?
      assert_not policy.destroy?
    end
  end

  test "a policyholder cannot update another policyholder's claim" do
    with_tenant(user: @other_policyholder, organization: @organization) do
      assert_not ClaimPolicy.new(@other_policyholder, @claim).update?
    end
  end

  test "an adjuster cannot create a claim but can work one" do
    with_tenant(user: @adjuster, organization: @organization) do
      policy = ClaimPolicy.new(@adjuster, @claim)

      assert_not policy.create?
      assert policy.update?
      assert_not policy.destroy?
    end
  end

  test "a claims manager can create and destroy" do
    with_tenant(user: @manager, organization: @organization) do
      policy = ClaimPolicy.new(@manager, @claim)

      assert policy.create?
      assert policy.update?
      assert policy.destroy?
    end
  end

  test "a user with no membership is denied everywhere" do
    stranger = build_user(name: "No Membership")

    with_tenant(user: stranger, organization: @organization) do
      policy = ClaimPolicy.new(stranger, @claim)

      assert_not policy.index?
      assert_not policy.show?
      assert_not policy.update?
    end
  end

  test "a policyholder's show payload hides adjuster-only fields" do
    @claim.update_columns(handoff_notes: "internal note", adjuster_notes: "private",
                          locked_by_email: @adjuster.email)

    with_tenant(user: @policyholder, organization: @organization) do
      payload = @claim.as_rhino_json

      assert_not payload.key?("handoff_notes")
      assert_not payload.key?("adjuster_notes")
      assert_not payload.key?("locked_by_email")
      assert payload.key?("claim_number")
    end
  end

  test "the policyholder cannot update a policy they do not own" do
    other_policy = build_policy(organization: @organization, user: @other_policyholder)

    with_tenant(user: @policyholder, organization: @organization) do
      assert_not InsurancePolicyPolicy.new(@policyholder, other_policy).update?
    end
  end
end
