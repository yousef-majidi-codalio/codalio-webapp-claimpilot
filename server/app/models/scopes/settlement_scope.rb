# frozen_string_literal: true

module Scopes
  # Settlements inherit visibility from their claim (AC-110).
  class SettlementScope < Rhino::ResourceScope
    def apply(relation)
      relation = relation.kept if relation.respond_to?(:kept)
      return relation unless role == "policyholder" && user

      relation.where(claim_id: Claim.where(user_id: user.id).select(:id))
    end
  end
end
