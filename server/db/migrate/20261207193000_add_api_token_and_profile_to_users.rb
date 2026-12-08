# frozen_string_literal: true

# Rhino v4 stores the bearer token issued by POST /api/auth/login in
# users.api_token (has_secure_token). The remaining columns are the
# policyholder registration profile named by the PRD (AC-26, AC-30..AC-33,
# AC-67, AC-125).
class AddApiTokenAndProfileToUsers < ActiveRecord::Migration[8.0]
  def change
    add_column :users, :api_token, :string
    add_index :users, :api_token, unique: true

    add_column :users, :first_name, :string
    add_column :users, :last_name, :string
    add_column :users, :date_of_birth, :date
    add_column :users, :phone_number, :string
    add_column :users, :city, :string
    add_column :users, :state, :string
    add_column :users, :postal_code, :string
    add_column :users, :phi_certified, :boolean, default: false, null: false
    add_column :users, :profile_completed, :boolean, default: false, null: false
  end
end
