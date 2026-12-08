# frozen_string_literal: true

module Scopes
  # The audit ledger is read-only and org-scoped; the policy already refuses
  # every mutating action, so no extra row filter is needed beyond tenancy.
  class AuditLogScope < Rhino::ResourceScope
    def apply(relation)
      relation.respond_to?(:kept) ? relation.kept : relation
    end
  end
end
