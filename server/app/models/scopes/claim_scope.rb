# frozen_string_literal: true

module Scopes
  # A policyholder sees only their own claims (AC-110).
  class ClaimScope < Rhino::ResourceScope
    def apply(relation)
      PolicyholderOwned.apply(relation, role: role, user: user, owner_column: :user_id)
    end
  end
end
