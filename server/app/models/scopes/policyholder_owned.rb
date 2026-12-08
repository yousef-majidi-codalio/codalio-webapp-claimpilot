# frozen_string_literal: true

module Scopes
  # Row-level visibility for every claim-scoped resource (Extra E1, AC-110).
  #
  # A policyholder only ever sees the records that belong to them; adjusters and
  # claims managers see the whole organization. The filter is a default scope, so
  # index, show, update and destroy lookups are all row-scoped — a policyholder
  # asking for someone else's claim id gets a 404, not a 403.
  #
  # Outside a request (jobs, rake, console) there is no user/role, so the scope
  # is a no-op and explicit `Rhino.for_user(...).in_organization(...)` context
  # governs what is read.
  module PolicyholderOwned
    module_function

    # @param relation [ActiveRecord::Relation]
    # @param user_column [Symbol] column on +relation+'s model holding the owner
    def apply(relation, role:, user:, owner_column: :user_id)
      relation = relation.kept if relation.respond_to?(:kept)
      return relation unless role == "policyholder" && user

      relation.where(owner_column => user.id)
    end
  end
end
