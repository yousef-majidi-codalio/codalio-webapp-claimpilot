# frozen_string_literal: true

class ClaimDocumentPolicy < Rhino::ResourcePolicy
  self.resource_slug = "claim_documents"

  def permitted_attributes_for_show(user)
    return [ "*" ] if has_role?(user, "policyholder") || has_role?(user, "adjuster") || has_role?(user, "claims_manager")
    []
  end
def hidden_attributes_for_show(user)
  []
end
  def permitted_attributes_for_create(user)
    return [
        "claim_id",
        "document_type",
        "file_name",
        "file_url",
        "file_size",
        "mime_type",
        "is_phi",
        "uploaded_at"
      ] if has_role?(user, "policyholder")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [ "is_phi", "extraction_status", "document_type" ] if has_role?(user, "adjuster")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
end
