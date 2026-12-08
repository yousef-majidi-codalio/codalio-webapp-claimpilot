# frozen_string_literal: true

class ClaimLineItemPolicy < Rhino::ResourcePolicy
  self.resource_slug = "claim_line_items"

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
        "claim_document_id",
        "line_number",
        "category",
        "description",
        "part_number",
        "part_type",
        "quantity_label",
        "part_cost",
        "labor_hours",
        "labor_rate",
        "labor_cost",
        "paint_materials_cost",
        "sales_tax",
        "amount",
        "benchmark_amount",
        "variance_percent",
        "confidence_score",
        "verified"
      ] if has_role?(user, "adjuster")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
  def permitted_attributes_for_update(user)
    return [
        "claim_id",
        "claim_document_id",
        "line_number",
        "category",
        "description",
        "part_number",
        "part_type",
        "quantity_label",
        "part_cost",
        "labor_hours",
        "labor_rate",
        "labor_cost",
        "paint_materials_cost",
        "sales_tax",
        "amount",
        "benchmark_amount",
        "variance_percent",
        "confidence_score",
        "verified"
      ] if has_role?(user, "adjuster")
    return [ "*" ] if has_role?(user, "claims_manager")
    []
  end
end
