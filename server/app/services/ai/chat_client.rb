# frozen_string_literal: true

require "json"
require "uri"

module Ai
  # The shared provider boundary for every in-app AI capability.
  #
  # `APP_AI_BASE_URL` is an OpenAI-compatible Chat Completions endpoint, so the
  # request is always `POST {APP_AI_BASE_URL}/chat/completions` with the model
  # named by `APP_AI_MODEL` (a Codalio alias — never rewritten here) and the key
  # from `APP_AI_API_KEY` in the bearer header. The three values are read from
  # the environment on every call and never appear in code, config or logs.
  #
  # Responses are normalised into `Ai::Error` subclasses so callers never have to
  # know about HTTP:
  #
  #   * 402 + error.code == "insufficient_credits" -> Error::InsufficientCredits,
  #     carrying the provider's own message so the UI can say the account is out
  #     of credits. It is never retried.
  #   * other 4xx/5xx                              -> Error::Provider
  #   * timeout / unreachable                      -> Error::Timeout / Provider
  #   * unusable envelope                          -> Error::MalformedResponse
  class ChatClient
    BASE_URL_ENV = "APP_AI_BASE_URL"
    API_KEY_ENV = "APP_AI_API_KEY"
    MODEL_ENV = "APP_AI_MODEL"
    INSUFFICIENT_CREDITS = "insufficient_credits"

    attr_reader :transport

    def self.configured?
      new.configured?
    end

    def initialize(transport: Transport.new)
      @transport = transport
    end

    def configured?
      [ base_url, api_key, model ].all? { |value| value.to_s.strip.present? }
    end

    # Sends one conversation and returns the assistant's text content.
    #
    # messages:        [{ "role" => "system"|"user"|"assistant", "content" => "..." }]
    # tools:           optional OpenAI tool declarations
    # response_format: optional, e.g. { "type" => "json_object" }
    def chat(messages:, tools: nil, response_format: nil, temperature: 0)
      assert_configured!

      payload = { "model" => model, "messages" => messages, "temperature" => temperature }
      payload["tools"] = tools if tools.present?
      payload["response_format"] = response_format if response_format.present?

      response = transport.post(
        url: endpoint,
        headers: {
          "Content-Type" => "application/json",
          "Authorization" => "Bearer #{api_key}"
        },
        body: JSON.generate(payload)
      )

      handle(response)
    end

    private

    def assert_configured!
      return if configured?

      raise Error::Configuration,
            "AI provider is not configured: #{BASE_URL_ENV}, #{API_KEY_ENV} and #{MODEL_ENV} must be set."
    end

    def handle(response)
      status = response.status.to_i

      if status == 402
        raise insufficient_credits_error(response)
      end

      raise provider_error(response) unless (200..299).cover?(status)

      content_for(response)
    end

    # The provider's own sentence is surfaced (never the whole body), so the user
    # can be told the account is out of credits without leaking a payload.
    def insufficient_credits_error(response)
      parsed = parse_body(response.body)
      error = parsed.is_a?(Hash) ? parsed["error"] : nil
      code = error.is_a?(Hash) ? error["code"].to_s : nil
      message = error.is_a?(Hash) ? error["message"].to_s : nil
      message = "The AI account is out of credits." if message.blank?

      if code == INSUFFICIENT_CREDITS
        Error::InsufficientCredits.new(message)
      else
        Error::Provider.new(message)
      end
    end

    def provider_error(response)
      status = response.status.to_i
      message =
        case status
        when 401, 403 then "AI provider rejected the credentials."
        when 404 then "AI provider endpoint was not found."
        when 429 then "AI provider rate limit reached."
        else "AI provider returned #{status}."
        end
      Error::Provider.new(message)
    end

    def content_for(response)
      parsed = parse_body(response.body)
      choice = parsed.is_a?(Hash) ? Array(parsed["choices"]).first : nil
      message = choice.is_a?(Hash) ? choice["message"] : nil
      content = message.is_a?(Hash) ? message["content"] : nil
      if content.is_a?(String) && content.strip.present?
        content
      else
        raise Error::MalformedResponse, "AI provider returned no message content."
      end
    end

    def parse_body(body)
      JSON.parse(body.to_s)
    rescue JSON::ParserError
      raise Error::MalformedResponse, "AI provider returned a non-JSON body."
    end

    def endpoint
      base = base_url.to_s.strip
      base = "#{base}/" unless base.end_with?("/")
      URI.join(base, "chat/completions").to_s
    end

    def base_url
      ENV[BASE_URL_ENV]
    end

    def api_key
      ENV[API_KEY_ENV]
    end

    def model
      ENV[MODEL_ENV]
    end
  end
end
