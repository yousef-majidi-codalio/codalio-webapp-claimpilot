# frozen_string_literal: true

require "test_helper"

# AC-43: line item math recalculates live.
# AC-44/AC-133: every override is written to the immutable audit ledger.
class ClaimLineItemTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
    @claim = build_claim(organization: @organization, policy: @policy, user: @user)
  end

  test "derives labor cost and the line amount" do
    item = ClaimLineItem.create!(
      organization_id: @organization.id, claim_id: @claim.id,
      category: "parts", description: "Bumper cover",
      part_cost: 620.00, labor_hours: 6.5, labor_rate: 62.00,
      paint_materials_cost: 180.00, sales_tax: 40.00
    )

    assert_equal 403.00.to_d, item.labor_cost
    assert_equal 1243.00.to_d, item.amount
  end

  test "recomputes variance against the benchmark" do
    item = ClaimLineItem.create!(
      organization_id: @organization.id, claim_id: @claim.id,
      category: "parts", description: "Bumper cover", part_cost: 120.00,
      benchmark_amount: 100.00
    )

    assert_equal 20.0.to_d, item.variance_percent
  end

  test "rejects a confidence score outside 0..1" do
    item = ClaimLineItem.new(organization_id: @organization.id, claim_id: @claim.id,
                             category: "parts", description: "Bumper cover",
                             confidence_score: 1.4)

    assert_not item.valid?
    assert item.errors[:confidence_score].any?
  end

  test "rejects a negative part cost" do
    item = ClaimLineItem.new(organization_id: @organization.id, claim_id: @claim.id,
                             category: "parts", description: "Bumper cover",
                             part_cost: -5)

    assert_not item.valid?
    assert item.errors[:part_cost].any?
  end

  # AC-44: "Every manual override of an OCR-extracted field is recorded in the operational audit log with previous value, updated value, adjuster ID, and timestamp."
  # Verifies: Updating an extracted line-item field writes a line_item_overridden AuditLog entry with previous and updated values, adjuster ID, and timestamp.
  test "records an audit entry when an adjuster overrides an extracted field" do
    item = ClaimLineItem.create!(
      organization_id: @organization.id, claim_id: @claim.id,
      category: "labor", description: "Bumper R&I", labor_hours: 4.0, labor_rate: 60.00
    )
    adjuster = build_user(name: "Adjuster Person")

    with_tenant(user: adjuster, organization: @organization) do
      item.update!(labor_rate: 75.00)
    end

    audit = AuditLog.where(claim_id: @claim.id, action: "line_item_overridden").order(:id).last

    assert_not_nil audit
    assert_equal "warning", audit.severity
    assert_equal adjuster.id, audit.user_id
    assert_equal 60.0, audit.metadata_json["previous_values"]["labor_rate"].to_f
    assert_equal 75.0, audit.metadata_json["updated_values"]["labor_rate"].to_f
  end
end
