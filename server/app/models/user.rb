# frozen_string_literal: true

class User < ApplicationRecord
  include Rhino::HasPermissions

  has_secure_password
  has_secure_token :api_token

  has_many :user_roles, dependent: :destroy
  has_many :organizations, through: :user_roles
  has_many :roles, through: :user_roles

  has_many :claims, dependent: :destroy
  has_many :insurance_policies, dependent: :destroy

  validates :name, presence: true
  validates :email, presence: true, uniqueness: true
  validates :api_token, uniqueness: true, allow_nil: true

  # The API token is a credential, never serialized.
  def as_json(options = {})
    super(options.merge(except: Array(options[:except]) | [ "api_token", "password_digest" ]))
  end

  def full_name
    [ first_name, last_name ].compact_blank.join(" ").presence || name
  end

  # A user is PHI-certified only when the flag is set; the HIPAA gate in
  # Api::ClaimsActionsController#phi_unlock refuses everyone else.
  def phi_certified?
    !!phi_certified
  end
end
