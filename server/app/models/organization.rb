# frozen_string_literal: true

class Organization < ApplicationRecord
  has_many :user_roles, dependent: :destroy
  has_many :users, through: :user_roles
  has_many :roles, through: :user_roles

  validates :name, presence: true
  validates :slug, presence: true, uniqueness: true

  before_validation :generate_slug, on: :create

  def as_json(options = {})
    super(options).merge(
      "users" => user_roles.includes(:user, :role).filter_map do |membership|
        member = membership.user
        next unless member

        member.as_json.merge(
          "role_id" => membership.role_id,
          "role" => membership.role&.as_json,
          "pivot" => {
            "user_id" => membership.user_id,
            "organization_id" => id,
            "role_id" => membership.role_id
          }
        )
      end
    )
  end

  private

  def generate_slug
    self.slug ||= name&.parameterize
  end
end
