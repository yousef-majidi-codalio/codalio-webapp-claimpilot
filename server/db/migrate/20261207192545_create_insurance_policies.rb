# frozen_string_literal: true

class CreateInsurancePolicies < ActiveRecord::Migration[8.0]
  def change
    create_table :insurance_policies do |t|
      t.references :organization, null: false, foreign_key: true
      t.references :user, foreign_key: true, null: true
      t.string :policy_number
      t.string :vehicle_vin, null: true
      t.string :vehicle_make_model_year, null: true
      t.decimal :coverage_limit, precision: 12, scale: 2, null: true
      t.decimal :deductible, precision: 12, scale: 2, null: true
      t.decimal :comprehensive_deductible, precision: 12, scale: 2, null: true
      t.decimal :medpay_limit, precision: 12, scale: 2, null: true
      t.string :rental_coverage, null: true
      t.string :status, default: "active"
      t.date :effective_date
      t.date :expiration_date
      t.string :payment_method_type, null: true
      t.string :payment_method_label, null: true
      t.string :payment_method_expires, null: true
      t.boolean :payment_method_verified
      t.boolean :stp_consent, default: true
      t.references :repair_shop, foreign_key: true, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
