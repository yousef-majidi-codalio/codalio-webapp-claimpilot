# frozen_string_literal: true

class CreateSettlements < ActiveRecord::Migration[8.0]
  def change
    create_table :settlements do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :claim, foreign_key: true
      t.decimal :approved_amount, precision: 12, scale: 2
      t.decimal :deductible_applied, precision: 12, scale: 2, null: true
      t.decimal :net_payout, precision: 12, scale: 2, null: true
      t.string :payment_method, null: true
      t.string :payment_status, default: "pending"
      t.datetime :processed_at, null: true
      t.references :repair_shop, foreign_key: true, null: true
      t.string :disbursement_type, null: true
      t.string :disbursement_reference, null: true
      t.string :deductible_charge_reference, null: true
      t.string :work_order_number, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
