# frozen_string_literal: true

require "test_helper"

# AC-4/AC-5/AC-112/AC-113: FNOL validation, claim numbering and identity.
# AC-110: a policyholder only sees their own claims.
class ClaimTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
  end

  # AC-113: "Saving FNOL step 1 creates (or updates) a draft claim with a generated claim number owned by the signed-in policyholder."
  # Verifies: Claim creation generates a CP-##### claim_number in draft status.
  test "generates a CP- claim number on create" do
    claim = build_claim(organization: @organization, policy: @policy, user: @user)

    assert_match(/\ACP-\d{5}\z/, claim.claim_number)
    assert_equal format("CP-%05d", claim.id), claim.claim_number
  end

  test "takes the owner, claimant name and vehicle from the policy" do
    claim = build_claim(organization: @organization, policy: @policy, user: @user)

    assert_equal @policy.user_id, claim.user_id
    assert_equal "Test User", claim.claimant_name
    assert_equal @policy.vehicle_make_model_year, claim.vehicle_description
    assert_equal @policy.vehicle_vin, claim.vehicle_vin
    assert_equal @policy.deductible, claim.deductible_amount
  end

  test "requires an incident date, location and narrative" do
    claim = Claim.new(organization_id: @organization.id, insurance_policy_id: @policy.id)

    assert_not claim.valid?
    assert_includes claim.errors[:incident_date], "can't be blank"
    assert_includes claim.errors[:incident_location], "can't be blank"
    assert_includes claim.errors[:incident_description], "can't be blank"
  end

  test "rejects an incident date before the policy inception" do
    claim = unsaved_claim(organization: @organization, policy: @policy,
                          incident_date: @policy.effective_date - 10)

    assert_not claim.valid?
    assert_match(/must fall inside the active policy period/, claim.errors[:incident_date].first)
  end

  test "rejects an incident date after policy expiry" do
    claim = unsaved_claim(organization: @organization, policy: @policy,
                          incident_date: @policy.expiration_date + 1)

    assert_not claim.valid?
    assert claim.errors[:incident_date].any?
  end

  test "rejects an incident on a cancelled policy" do
    cancelled = build_policy(organization: @organization, user: @user, status: "cancelled")
    claim = unsaved_claim(organization: @organization, policy: cancelled)

    assert_not claim.valid?
    assert_match(/must fall inside the active policy period/, claim.errors[:incident_date].first)
  end

  test "rejects an unknown status" do
    claim = unsaved_claim(organization: @organization, policy: @policy, status: "teleported")

    assert_not claim.valid?
    assert_includes claim.errors[:status], "is not included in the list"
  end

  test "rejects an out of range fraud score" do
    claim = build_claim(organization: @organization, policy: @policy, user: @user)
    claim.fraud_score = 101

    assert_not claim.valid?
    assert claim.errors[:fraud_score].any?
  end

  test "exposes the status label the UI renders" do
    claim = build_claim(organization: @organization, policy: @policy, user: @user,
                        status: "auto_approved")

    assert_equal "Approved - Auto STP", claim.status_label
  end

  test "the policyholder scope hides another policyholder's claim" do
    mine = build_claim(organization: @organization, policy: @policy, user: @user)
    other_user = build_user(name: "Other Person")
    other_policy = build_policy(organization: @organization, user: other_user)
    theirs = build_claim(organization: @organization, policy: other_policy, user: other_user)

    add_membership(@user, @organization, "policyholder")
    add_membership(other_user, @organization, "policyholder")

    with_tenant(user: @user, organization: @organization) do
      ids = Claim.pluck(:id)

      assert_includes ids, mine.id
      assert_not_includes ids, theirs.id
      assert_nil Claim.find_by(id: theirs.id)
    end
  end

  test "an adjuster sees every claim in the organization" do
    adjuster = build_user(name: "Adjuster Person")
    add_membership(adjuster, @organization, "adjuster")
    mine = build_claim(organization: @organization, policy: @policy, user: @user)

    with_tenant(user: adjuster, organization: @organization) do
      assert_includes Claim.pluck(:id), mine.id
    end
  end

  test "emits the nested repair shop key the screens read" do
    shop = build_repair_shop(organization: @organization, name: "Apex Collision")
    claim = build_claim(organization: @organization, policy: @policy, user: @user,
                        repair_shop_id: shop.id)
    add_membership(@user, @organization, "policyholder")

    with_tenant(user: @user, organization: @organization) do
      payload = claim.as_rhino_json

      assert_equal "Apex Collision", payload["repair_shop"]["name"]
      assert_equal claim.claim_number, payload["claim_number"]
      assert_equal claim.claimant_name, payload["claimant_name"]
      assert_equal "Draft", payload["status_label"]
    end
  end
end
