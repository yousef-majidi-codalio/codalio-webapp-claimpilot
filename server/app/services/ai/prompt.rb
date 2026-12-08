# frozen_string_literal: true

module Ai
  # Reads the capability's `ai/<slug>/prompt.md`.
  #
  # Read fresh on EVERY call on purpose: Project settings rewrites the file in
  # the running preview, and the next request must use the new text without a
  # restart. Nothing here is memoised, cached in a constant or loaded at boot.
  module Prompt
    DIRECTORY = "ai"

    module_function

    def read(slug)
      path = path_for(slug)
      unless File.file?(path)
        raise Error::Configuration, "Prompt file is missing: #{relative(path)}"
      end

      text = File.read(path)
      raise Error::Configuration, "Prompt file is empty: #{relative(path)}" if text.strip.empty?

      text
    end

    def path_for(slug)
      Rails.root.join(DIRECTORY, slug.to_s, "prompt.md")
    end

    def relative(path)
      path.to_s.delete_prefix("#{Rails.root}/")
    end
  end
end
