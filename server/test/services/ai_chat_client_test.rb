# frozen_string_literal: true

require "test_helper"

# The shared provider boundary: URL, auth, model, response normalisation and
# error mapping. The network is doubled at `Ai::Transport#post`, so the real
# ChatClient code path runs without a live model.
class AiChatClientTest < ActiveSupport::TestCase
  test "an unconfigured provider raises before any request is made" do
    with_ai_provider(configured: false) do |requests|
      error = assert_raises(Ai::Error::Configuration) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end

      assert_includes error.message, "APP_AI_BASE_URL"
      assert_empty requests
    end
  end

  test "calls the chat completions endpoint with the configured model and bearer key" do
    with_ai_provider(content: "hello") do |requests|
      content = Ai::ChatClient.new.chat(
        messages: [ { "role" => "user", "content" => "hi" } ],
        response_format: { "type" => "json_object" }
      )

      assert_equal "hello", content
      request = requests.first

      assert_equal "https://ai.example.test/v1/chat/completions", request[:url]
      assert_equal "Bearer test-api-key", request[:headers]["Authorization"]

      body = JSON.parse(request[:body])

      assert_equal "test-model-alias", body["model"]
      assert_equal({ "type" => "json_object" }, body["response_format"])
      assert_equal "hi", body["messages"].first["content"]
    end
  end

  test "a base url with a trailing slash still resolves to chat/completions" do
    with_ai_provider(content: "ok") do |requests|
      ENV["APP_AI_BASE_URL"] = "https://ai.example.test/v1/"
      Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])

      assert_equal "https://ai.example.test/v1/chat/completions", requests.first[:url]
    end
  end

  test "402 insufficient_credits is its own error carrying the provider message" do
    body = JSON.generate("error" => { "code" => "insufficient_credits",
                                      "message" => "Account balance exhausted." })
    with_ai_provider(body: body, status: 402) do
      error = assert_raises(Ai::Error::InsufficientCredits) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end

      assert_equal "Account balance exhausted.", error.message
    end
  end

  test "402 with another code is a generic provider error" do
    body = JSON.generate("error" => { "code" => "quota_exceeded", "message" => "No." })
    with_ai_provider(body: body, status: 402) do
      assert_raises(Ai::Error::Provider) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end
    end
  end

  test "authentication and rate-limit failures are normalised" do
    with_ai_provider(status: 401) do
      error = assert_raises(Ai::Error::Provider) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end

      assert_includes error.message, "credentials"
    end

    with_ai_provider(status: 429) do
      error = assert_raises(Ai::Error::Provider) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end

      assert_includes error.message, "rate limit"
    end
  end

  test "a non-JSON body and a missing message are malformed responses" do
    with_ai_provider(body: "not json", status: 200) do
      assert_raises(Ai::Error::MalformedResponse) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end
    end

    with_ai_provider(body: JSON.generate("choices" => []), status: 200) do
      assert_raises(Ai::Error::MalformedResponse) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end
    end
  end

  test "a transport timeout surfaces as Ai::Error::Timeout" do
    with_ai_provider(raise_error: Ai::Error::Timeout.new("timed out")) do
      assert_raises(Ai::Error::Timeout) do
        Ai::ChatClient.new.chat(messages: [ { "role" => "user", "content" => "hi" } ])
      end
    end
  end

  test "no provider url, key or model literal lives in the source" do
    source = Rails.root.join("app/services/ai/chat_client.rb").read

    assert_includes source, "APP_AI_BASE_URL"
    assert_no_match(%r{https?://}, source)
    assert_no_match(/sk-[A-Za-z0-9]/, source)
    assert_no_match(/gpt-|claude-|gemini-/i, source)
  end
end
