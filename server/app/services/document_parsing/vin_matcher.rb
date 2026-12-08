# frozen_string_literal: true

module DocumentParsing
  # Cross-references the VIN printed on a document against the policy vehicle
  # (AC-37). A mismatch never blocks the upload — it flags the claim.
  module VinMatcher
    module_function

    def call(extracted_vin, policy_vin)
      return :not_found if extracted_vin.blank?
      return :not_applicable if policy_vin.blank?

      extracted_vin.to_s.strip.casecmp(policy_vin.to_s.strip).zero? ? :match : :mismatch
    end
  end
end
