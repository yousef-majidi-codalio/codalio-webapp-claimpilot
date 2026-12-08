# frozen_string_literal: true

require "test_helper"

# AC-53/AC-54/AC-124: STP rule ceilings, fraud threshold defaults and dual control.
class StpPolicyRuleTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
  end

  def build_rule(attributes = {})
    StpPolicyRule.new({
      organization_id: @organization.id,
      rule_code: "STP-#{SecureRandom.random_number(900) + 100}",
      rule_name: "Glass rule",
      max_claim_amount: 2_000
    }.merge(attributes))
  end

  test "requires a code, a name and a cap" do
    rule = StpPolicyRule.new(organization_id: @organization.id)

    assert_not rule.valid?
    assert_includes rule.errors[:rule_code], "can't be blank"
    assert_includes rule.errors[:rule_name], "can't be blank"
    assert_includes rule.errors[:max_claim_amount], "can't be blank"
  end

  test "enforces the 5000 dollar system ceiling" do
    assert build_rule(max_claim_amount: 5_000).valid?
    assert_not build_rule(max_claim_amount: 5_000.01).valid?
  end

  # AC-54: "Manager can set the maximum allowable fraud risk score threshold (default 29) for automated decisioning."
  # Verifies: StpPolicyRule defaults max_fraud_score to 29 and is_active to true.
  test "defaults the fraud threshold to 29 and the rule to active" do
    rule = build_rule
    rule.valid?

    assert_equal 29, rule.max_fraud_score
    assert rule.is_active
  end

  test "flags dual control above 2500 dollars" do
    assert_not build_rule(max_claim_amount: 2_500).tap(&:valid?).dual_control_required?
    assert build_rule(max_claim_amount: 2_750).tap(&:valid?).dual_control_required?
  end

  test "matches a claim by cap, fraud score and claim type" do
    rule = build_rule(max_claim_amount: 2_000, max_fraud_score: 29,
                      allowed_claim_types: %w[windshield]).tap(&:save!)

    claim = Claim.new(total_claimed_amount: 1_200, fraud_score: 12, claim_type: "windshield")
    assert rule.matches?(claim)

    claim.fraud_score = 40
    assert_not rule.matches?(claim)

    claim.fraud_score = 12
    claim.total_claimed_amount = 2_100
    assert_not rule.matches?(claim)

    claim.total_claimed_amount = 1_200
    claim.claim_type = "collision"
    assert_not rule.matches?(claim)
  end

  test "an inactive rule matches nothing" do
    rule = build_rule(is_active: false).tap(&:save!)
    claim = Claim.new(total_claimed_amount: 100, fraud_score: 5, claim_type: "windshield")

    assert_not rule.matches?(claim)
  end
end
