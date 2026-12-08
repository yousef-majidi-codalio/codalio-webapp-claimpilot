# frozen_string_literal: true

require "test_helper"

# AC-98/AC-99/AC-108/AC-118/AC-135: the deductible is charged before the shop is
# paid, and a failed charge holds the disbursement instead of approving.
class SettlementsTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
  end

  # AC-98: "Upon auto-approval, ClaimPilot immediately charges the policyholder's payment method on file for the applicable policy deductible amount, then triggers automated electronic direct deposit disbursement of the net approved settlement (repair estimate less deductible) to the selected certified partner repair shop, setting claim status to 'Approved - Auto STP'."
  # Verifies: Settlements::AutoApprove charges the deductible, disburses net payout to the certified repair shop, and marks the claim auto_approved.
  test "auto approval charges the deductible and disburses the net balance" do
    claim, policy, shop = build_stp_ready_claim(organization: @organization, user: @user,
                                                deductible: 500)
    result = Settlements::AutoApprove.call(claim, user: @user)

    assert result.approved
    settlement = result.settlement.reload

    assert_equal "completed", settlement.payment_status
    assert_match(/\ASANDBOX-DED-/, settlement.deductible_charge_reference)
    assert_match(/\ASANDBOX-(RTP|ACH)-/, settlement.disbursement_reference)
    assert_equal shop.id, settlement.repair_shop_id
    # Line items total 1,171.60 (852.00 parts + 190.00 labor + 129.60 paint).
    assert_equal 1_171.60.to_d, settlement.approved_amount
    assert_equal 671.60.to_d, settlement.net_payout
    assert_equal "auto_approved", claim.reload.status
    assert claim.stp_eligible
    assert AuditLog.exists?(claim_id: claim.id, action: "deductible_charged")
    assert AuditLog.exists?(claim_id: claim.id, action: "stp_auto_approved")
    assert_equal "sandbox", AuditLog.where(claim_id: claim.id, action: "deductible_charged")
                                 .last.metadata_json["gateway_mode"]
  end

  # AC-118: "A failed deductible charge holds shop disbursement and surfaces a payment-method update prompt instead of approving the payout."
  # Verifies: A declined deductible charge sets payment_status to failed, withholds disbursement_reference, and parks the claim in under_review.
  test "a declined payment method holds the disbursement and parks the claim" do
    claim, _policy, _shop = build_stp_ready_claim(organization: @organization, user: @user)
    claim.insurance_policy.update_columns(payment_method_label: "Declined card on file")

    result = Settlements::AutoApprove.call(claim, user: @user)

    assert_not result.approved
    assert result.charge.failed?

    settlement = result.settlement.reload

    assert_equal "failed", settlement.payment_status
    assert_nil settlement.deductible_charge_reference
    assert_nil settlement.disbursement_reference
    claim.reload

    assert_equal "under_review", claim.status
    assert_equal "deductible_charge_failed", claim.stp_disqualification_reason
    assert AuditLog.exists?(claim_id: claim.id, action: "deductible_charge_failed")
  end

  test "a policy with no payment method on file cannot be charged" do
    claim, policy, = build_stp_ready_claim(organization: @organization, user: @user)
    policy.update_columns(payment_method_label: nil)

    result = Settlements::AutoApprove.call(claim, user: @user)

    assert_not result.approved
    assert_match(/No payment method on file/, result.charge.message)
  end

  # AC-106: "When direct shop payment is selected, the workbench validates the certified partner shop's direct deposit credentials and generates a direct disbursement payment reference ID."
  # Verifies: Settlements::Disbursement validates the repair shop's certification status and payout credentials before issuing a disbursement reference.
  test "an uncertified shop blocks the direct disbursement" do
    claim, _policy, shop = build_stp_ready_claim(organization: @organization, user: @user)
    shop.update_columns(certification_status: "Suspended")

    settlement = claim.settlements.create!(
      organization_id: @organization.id, approved_amount: 1_000, deductible_applied: 500,
      repair_shop_id: shop.id
    )

    error = assert_raises(ArgumentError) { Settlements::Disbursement.call(settlement) }
    assert_match(/cannot receive a direct disbursement/, error.message)
    assert_nil settlement.reload.disbursement_reference
  end

  # AC-109: "All adjustments, decision notes, repair shop disbursement routing, and payment reference numbers are written immutably to the claim record and audit database."
  # Verifies: Settlements::AdjusterApprove persists approved amounts, notes, shop routing, and payment references to Claim, Settlement, and AuditLog.
  test "adjuster approval records the decision and the payment reference" do
    claim, _policy, shop = build_stp_ready_claim(organization: @organization, user: @user)
    result = Settlements::AdjusterApprove.call(claim, approved_amount: 1_200.00,
                                                     deductible_applied: 500.00,
                                                     disbursement_type: "rtp", user: @user,
                                                     notes: "Approved after photo review")

    assert_equal "approved", claim.reload.status
    assert_equal 1_200.00.to_d, claim.approved_settlement_amount
    assert_match(/\ASANDBOX-RTP-/, result.disbursement_reference)
    assert_equal shop.id, result.settlement.reload.repair_shop_id
    audit = AuditLog.where(claim_id: claim.id, action: "settlement_approved").last

    assert_equal 700.0, audit.metadata_json["net_payout"]
  end
end
