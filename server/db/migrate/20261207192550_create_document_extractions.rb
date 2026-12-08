# frozen_string_literal: true

class CreateDocumentExtractions < ActiveRecord::Migration[8.0]
  def change
    create_table :document_extractions do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim_document, foreign_key: true
      t.json :extracted_data_json, null: true
      t.string :extracted_vin, null: true
      t.decimal :extracted_estimate_total, precision: 12, scale: 2, null: true
      t.float :confidence_score, null: true
      t.string :extraction_status, default: "pending"
      t.integer :line_item_count, null: true
      t.datetime :parsed_at, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
