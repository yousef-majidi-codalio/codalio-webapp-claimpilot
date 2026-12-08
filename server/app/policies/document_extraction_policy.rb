# frozen_string_literal: true

class DocumentExtractionPolicy < Rhino::ResourcePolicy
  self.resource_slug = "document_extractions"

  def permitted_attributes_for_show(user)
    return [
        "id",
        "claim_document_id",
        "extracted_vin",
        "extracted_estimate_total",
        "confidence_score",
        "extraction_status",
        "line_item_count",
        "parsed_at"
      ] if has_role?(user, "policyholder")
    return [ "*" ] if has_role?(user, "adjuster") || has_role?(user, "claims_manager")
    []
  end
def hidden_attributes_for_show(user)
  []
end
  def permitted_attributes_for_create(user)
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [
        "extracted_data_json",
        "extracted_vin",
        "extracted_estimate_total",
        "confidence_score",
        "extraction_status",
        "line_item_count",
        "parsed_at"
      ] if has_role?(user, "adjuster")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
end
