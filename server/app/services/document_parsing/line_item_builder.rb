# frozen_string_literal: true

module DocumentParsing
  # Rebuilds the claim's line items from one validated extraction (Extra E6).
  #
  # The numbers come from `Ai::DocumentExtraction`, which recomputes the labour
  # cost from hours x rate and keeps parts, labour and materials in separate
  # columns, so this class only persists them.
  #
  # Idempotent: re-parsing a document replaces only the rows that document
  # produced, so an adjuster's manual rows on other documents are untouched.
  class LineItemBuilder
    def self.call(document, result)
      ClaimLineItem.where(claim_document_id: document.id).delete_all

      result.items.each_with_index.map do |item, index|
        ClaimLineItem.create!(
          organization_id: document.organization_id,
          claim_id: document.claim_id,
          claim_document_id: document.id,
          line_number: item["line_number"].presence || index + 1,
          category: item["category"],
          description: item["description"].to_s[0, 255],
          part_number: item["part_number"],
          part_type: item["part_type"],
          part_cost: item["part_cost"],
          labor_hours: item["labor_hours"],
          labor_rate: item["labor_rate"],
          paint_materials_cost: item["paint_materials_cost"],
          confidence_score: item["confidence_score"]
        )
      end
    end
  end
end
