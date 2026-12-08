# frozen_string_literal: true

module Scopes
  # A policyholder sees only the policies issued to them (AC-110).
  class InsurancePolicyScope < Rhino::ResourceScope
    def apply(relation)
      PolicyholderOwned.apply(relation, role: role, user: user, owner_column: :user_id)
    end
  end
end
