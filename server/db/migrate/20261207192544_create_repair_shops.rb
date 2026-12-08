# frozen_string_literal: true

class CreateRepairShops < ActiveRecord::Migration[8.0]
  def change
    create_table :repair_shops do |t|
      t.references :organization, null: false, foreign_key: true
      t.string :name
      t.string :certification_number, null: true
      t.string :partner_code, null: true
      t.string :certification_status, default: "Active"
      t.string :contact_name, null: true
      t.string :contact_email, null: true
      t.string :phone_number, null: true
      t.string :street_address, null: true
      t.string :city, null: true
      t.string :state, null: true
      t.string :postal_code, null: true
      t.string :payout_account_token, null: true
      t.decimal :rating, precision: 3, scale: 1, null: true
      t.integer :review_count, default: 0
      t.decimal :distance_miles, precision: 5, scale: 1, null: true
      t.string :next_bay_slot, null: true
      t.json :tags, null: true
      t.json :badges, null: true
      t.boolean :accepts_rtp, default: true
      t.decimal :hourly_labor_rate, precision: 10, scale: 2, null: true
      t.datetime :discarded_at
      t.index :discarded_at
      t.timestamps
    end
  end
end
