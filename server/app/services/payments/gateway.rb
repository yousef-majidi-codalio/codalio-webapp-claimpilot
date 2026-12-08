# frozen_string_literal: true

module Payments
  # Payment gateway adapter for the policyholder deductible (Extra E9).
  #
  # A real gateway is addressed by PAYMENT_GATEWAY_URL. When it is not
  # configured the adapter runs in SANDBOX mode: it returns a reference prefixed
  # `SANDBOX-`, never claims a real capture, and every settlement it produces
  # carries `"gateway_mode": "sandbox"` in its audit metadata so a reader can
  # never mistake it for money that moved.
  class Gateway
    Result = Struct.new(:status, :reference, :mode, :message, keyword_init: true) do
      def failed?
        status == :failed
      end

      def sandbox?
        mode == "sandbox"
      end
    end

    DECLINE_LABEL = /declin/i

    def self.configured?
      ENV["PAYMENT_GATEWAY_URL"].present?
    end

    def self.charge(amount:, policy:, claim:, idempotency_key: nil)
      new(amount: amount, policy: policy, claim: claim, idempotency_key: idempotency_key).charge
    end

    def initialize(amount:, policy:, claim:, idempotency_key: nil)
      @amount = amount.to_d
      @policy = policy
      @claim = claim
      @idempotency_key = idempotency_key
    end

    def charge
      return failure("No payment method on file for this policy.") if @policy.nil?
      return failure("No payment method on file for this policy.") unless @policy.payment_method_on_file?
      return failure("The payment method on file was declined.") if declined_label?
      return failure("Deductible amount must be greater than zero.") unless @amount.positive?

      return remote_charge if self.class.configured?

      Result.new(status: :succeeded,
                 reference: "SANDBOX-DED-#{@claim.id}-#{SecureRandom.hex(4).upcase}",
                 mode: "sandbox",
                 message: "Sandbox charge recorded; no funds were moved.")
    end

    private

    def declined_label?
      @policy.payment_method_label.to_s.match?(DECLINE_LABEL)
    end

    def failure(message)
      Result.new(status: :failed, reference: nil, mode: self.class.configured? ? "live" : "sandbox",
                 message: message)
    end

    def remote_charge
      uri = URI.parse(ENV["PAYMENT_GATEWAY_URL"])
      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = uri.scheme == "https"
      http.open_timeout = 3
      http.read_timeout = 8

      request = Net::HTTP::Post.new(uri)
      request["Content-Type"] = "application/json"
      request["Idempotency-Key"] = @idempotency_key.to_s if @idempotency_key
      request.body = {
        amount_cents: (@amount * 100).to_i,
        payment_method: @policy.payment_method_type,
        payment_method_label: @policy.payment_method_label,
        description: "Deductible for claim #{@claim.claim_number}"
      }.to_json

      response = http.request(request)
      body = JSON.parse(response.body) rescue {}

      if response.is_a?(Net::HTTPSuccess) && body["reference"].present?
        Result.new(status: :succeeded, reference: body["reference"], mode: "live",
                   message: body["message"])
      else
        failure(body["message"] || "Gateway rejected the charge (#{response.code}).")
      end
    rescue StandardError => e
      failure("Gateway error: #{e.message}")
    end
  end
end
