# frozen_string_literal: true

# The audit ledger is append-only for every role (Extra E13, AC-72).
#
# Only claims managers may read it; nobody may write through the API. Rows are
# produced exclusively by Audit::Recorder, which chains them by hash.
class AuditLogPolicy < Rhino::ResourcePolicy
  self.resource_slug = "audit_logs"

  def create?
    false
  end

  def update?
    false
  end

  def destroy?
    false
  end

  def permitted_attributes_for_show(user)
    return [ "*" ] if has_role?(user, "claims_manager")

    []
  end

  def hidden_attributes_for_show(_user)
    []
  end

  def permitted_attributes_for_create(_user)
    []
  end

  def permitted_attributes_for_update(_user)
    []
  end
end
