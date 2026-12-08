# frozen_string_literal: true

module Ai
  # Every failure raised by the AI boundary. Nothing above this layer inspects a
  # provider payload: it maps one of these to an HTTP status instead.
  #
  # The subclasses are nested so that referencing `Ai::Error::Timeout` loads this
  # one file (Zeitwerk resolves `Ai::Error` first and the nested constants come
  # with it), and so that `rescue Ai::Error` catches all of them.
  class Error < StandardError
    # The provider connection is not configured for this environment.
    class Configuration < Error; end

    # The caller did not supply the input the capability needs: the request is
    # rejected before any provider call is made.
    class InvalidInput < Error; end

    # The provider answered, but not with something usable.
    class Provider < Error; end

    # HTTP 402 with error.code == "insufficient_credits": the account is out of
    # credits. Never retried; the provider's own message is surfaced to the user.
    class InsufficientCredits < Provider; end

    # Connection timeout / read timeout / unreachable host.
    class Timeout < Error; end

    # The response envelope was not the documented Chat Completions shape.
    class MalformedResponse < Provider; end

    # The model's output failed validation against the capability schema.
    class InvalidOutput < Error
      attr_reader :errors

      def initialize(message = nil, errors: [])
        @errors = errors
        super(message)
      end
    end
  end
end
