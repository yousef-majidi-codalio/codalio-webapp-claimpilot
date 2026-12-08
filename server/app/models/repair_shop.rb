# frozen_string_literal: true

class RepairShop < Rhino::RhinoModel
  include Rhino::BelongsToOrganization
  include Discard::Model

  has_many :claims, dependent: :nullify
  has_many :settlements, dependent: :nullify
  has_many :insurance_policies, dependent: :nullify

  rhino_filters :name, :partner_code, :certification_status, :city, :state, :postal_code,
                :accepts_rtp
  rhino_sorts :name, :rating, :review_count, :distance_miles, :created_at
  rhino_fields :id, :name, :partner_code, :certification_number, :certification_status,
               :contact_name, :contact_email, :phone_number, :street_address, :city, :state,
               :postal_code, :rating, :review_count, :distance_miles, :next_bay_slot, :tags,
               :badges, :accepts_rtp, :hourly_labor_rate, :payout_account_token, :created_at
  rhino_includes :claims
  rhino_search :name, :partner_code, :certification_number, :postal_code

  validates :name, presence: true, length: { maximum: 255 }
  validates :rating,
            numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 5 },
            allow_nil: true
  validates :review_count, :distance_miles,
            numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
  validates :hourly_labor_rate, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true

  def certified?
    certification_status.to_s.casecmp("active").zero?
  end

  # Direct deposit needs certification, RTP support and a payout account.
  def disbursement_ready?
    certified? && accepts_rtp && payout_account_token.present?
  end
end
