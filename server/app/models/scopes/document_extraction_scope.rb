# frozen_string_literal: true

module Scopes
  # Extractions inherit visibility from their document's claim (AC-110).
  class DocumentExtractionScope < Rhino::ResourceScope
    def apply(relation)
      relation = relation.kept if relation.respond_to?(:kept)
      return relation unless role == "policyholder" && user

      relation.where(claim_document_id: ClaimDocument.where(
        claim_id: Claim.where(user_id: user.id).select(:id)
      ).select(:id))
    end
  end
end
