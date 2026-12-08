# frozen_string_literal: true

class CreateClaimLineItems < ActiveRecord::Migration[8.0]
  def change
    create_table :claim_line_items do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim, foreign_key: true
      t.references :claim_document, foreign_key: true, null: true
      t.integer :line_number, null: true
      t.string :category
      t.string :description
      t.string :part_number, null: true
      t.string :part_type, null: true
      t.string :quantity_label, null: true
      t.decimal :part_cost, precision: 12, scale: 2, null: true
      t.decimal :labor_hours, precision: 8, scale: 2, null: true
      t.decimal :labor_rate, precision: 10, scale: 2, null: true
      t.decimal :labor_cost, precision: 12, scale: 2, null: true
      t.decimal :paint_materials_cost, precision: 12, scale: 2, null: true
      t.decimal :sales_tax, precision: 12, scale: 2, null: true
      t.decimal :amount, precision: 12, scale: 2, null: true
      t.decimal :benchmark_amount, precision: 12, scale: 2, null: true
      t.decimal :variance_percent, precision: 8, scale: 2, null: true
      t.float :confidence_score, null: true
      t.boolean :verified
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
