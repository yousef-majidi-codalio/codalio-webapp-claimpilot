# frozen_string_literal: true

require "json"
require "json_schemer"

module Ai
  # Reads the capability's `ai/<slug>/schema.json` and validates model output
  # against it with a real JSON Schema validator (json_schemer), so types,
  # required fields, nested objects, enums, formats and additionalProperties are
  # all enforced — not a hand-written check of the required keys.
  #
  # The schema is re-read on every validation, for the same reason the prompt is:
  # Project settings can rewrite it in a running process.
  module Schema
    DIRECTORY = "ai"

    module_function

    def load(slug)
      path = path_for(slug)
      unless File.file?(path)
        raise Error::Configuration, "Schema file is missing: #{relative(path)}"
      end

      document = JSON.parse(File.read(path))
      unless document.is_a?(Hash)
        raise Error::Configuration, "Schema file is not a JSON object: #{relative(path)}"
      end

      document
    rescue JSON::ParserError => e
      raise Error::Configuration, "Schema file is not valid JSON (#{relative(path)}): #{e.message}"
    end

    # Returns the data unchanged when it is valid; raises with the full list of
    # violations otherwise. Unknown/extra keys are rejected wherever the schema
    # sets additionalProperties: false.
    def validate!(slug, data)
      schema = load(slug)
      errors = JSONSchemer.schema(schema).validate(data).map do |violation|
        "#{violation['instanceLocation']} #{violation['error']}"
      end
      if errors.any?
        raise Error::InvalidOutput.new(
          "Model output did not match #{relative(path_for(slug))}: #{errors.first(5).join('; ')}",
          errors: errors
        )
      end

      data
    end

    def path_for(slug)
      Rails.root.join(DIRECTORY, slug.to_s, "schema.json")
    end

    def relative(path)
      path.to_s.delete_prefix("#{Rails.root}/")
    end
  end
end
