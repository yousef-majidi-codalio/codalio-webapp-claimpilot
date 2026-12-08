# frozen_string_literal: true

require "test_helper"

# AC-70/AC-72/AC-122: the ledger is hash-chained and append-only.
class AuditLogTest < ActiveSupport::TestCase
  setup do
    @organization = build_organization
    @user = build_user
  end

  test "chains each row to the previous hash" do
    first = Audit::Recorder.call(organization: @organization, user: @user,
                                 action: "claim_submitted", category: "claim")
    second = Audit::Recorder.call(organization: @organization, user: @user,
                                  action: "phi_records_unlocked", category: "phi_access",
                                  phi_accessed: true)

    assert first.record_hash.present?
    assert_not_equal first.record_hash, second.record_hash
    expected = Digest::SHA256.hexdigest(
      "#{first.record_hash}:#{[ second.action, second.category, second.target_object,
                               second.claim_id, second.user_id, second.severity,
                               second.timestamp.to_f ].join('|')}"
    )
    assert_equal expected, second.record_hash
  end

  # AC-72: "Audit log entries are read-only and cryptographically hashed; attempting to alter or delete log entries is blocked by system-level integrity constraints."
  # Verifies: Attempting to update an AuditLog row raises ActiveRecord::ReadOnlyRecord and leaves the row unchanged.
  test "refuses to update an existing entry" do
    entry = Audit::Recorder.call(organization: @organization, user: @user,
                                 action: "claim_submitted", category: "claim")

    assert_raises(ActiveRecord::ReadOnlyRecord) { entry.update!(action: "tampered") }
    assert_equal "claim_submitted", entry.reload.action
  end

  # AC-122: "Audit log rows are immutable and hash-chained so any tampering or deletion attempt is rejected."
  # Verifies: Attempting to destroy an AuditLog row raises ActiveRecord::ReadOnlyRecord and preserves the record.
  test "refuses to destroy an entry" do
    entry = Audit::Recorder.call(organization: @organization, user: @user,
                                 action: "claim_submitted", category: "claim")

    assert_raises(ActiveRecord::ReadOnlyRecord) { entry.destroy }
    assert AuditLog.exists?(entry.id)
  end

  test "requires an organization" do
    assert_raises(ArgumentError) do
      Audit::Recorder.call(organization: nil, action: "claim_submitted")
    end
  end

  test "is never writable through the API policy" do
    policy = AuditLogPolicy.new(@user, AuditLog.new)

    assert_not policy.create?
    assert_not policy.update?
    assert_not policy.destroy?
  end

  test "emits the actor name the audit viewer reads" do
    add_membership(@user, @organization, "claims_manager")
    entry = Audit::Recorder.call(organization: @organization, user: @user,
                                 action: "claim_submitted", category: "claim")

    with_tenant(user: @user, organization: @organization) do
      assert_equal "Test User", entry.as_rhino_json["user"]["name"]
    end
  end
end
