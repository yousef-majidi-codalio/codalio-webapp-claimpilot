# frozen_string_literal: true

# Rhino's model-validation create path only checks the fields that were
# submitted, so an empty payload reaches `create!` and escapes as a raw
# ActiveRecord::RecordInvalid (500). This maps it to the same 422 error shape
# every other validation failure uses.
Rails.application.config.to_prepare do
  Rhino::ResourcesController.rescue_from(ActiveRecord::RecordInvalid) do |e|
    render json: { errors: e.record.errors.to_hash }, status: :unprocessable_entity
  end
end
