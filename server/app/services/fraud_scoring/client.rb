# frozen_string_literal: true

require "erb"
require "json"
require "net/http"

module FraudScoring
  # HTTP adapter for the Python LangGraph fraud agent (Extra E7).
  #
  # The agent is a separate long-running service (see .codalio/service-plan.json,
  # part `fraud-scoring-agent`). It is addressed by FRAUD_SCORING_AGENT_URL (the
  # `<SLUG>_URL` convention; FRAUD_AGENT_URL is honoured as a legacy alias) and
  # authenticated with the shared APP_SERVICE_TOKEN. It exposes POST /evaluate
  # with the claim payload below and answers with the `output_schema` documented
  # on the PRD capability.
  #
  # This adapter never swallows its own failures: a timeout, connection error or
  # non-2xx response raises, so FraudScoring::Evaluator can fail safe and route
  # the claim to a human adjuster.
  class Client
    OPEN_TIMEOUT = 2
    READ_TIMEOUT = 5

    class Error < StandardError; end
    class TimeoutError < Error; end

    # The agent answered 402 with error == "insufficient_credits": the AI account
    # behind the agent is out of credits. Surfaced to the user, never retried.
    class InsufficientCredits < Error; end

    def self.configured?
      base_url.present?
    end

    def self.base_url
      ENV["FRAUD_SCORING_AGENT_URL"].presence || ENV["FRAUD_AGENT_URL"].presence
    end

    # The shared service token; FRAUD_AGENT_TOKEN is honoured as a legacy alias.
    def self.token
      ENV["APP_SERVICE_TOKEN"].presence || ENV["FRAUD_AGENT_TOKEN"].presence
    end

    def self.evaluate(claim)
      new(claim).evaluate
    end

    def initialize(claim)
      @claim = claim
    end

    def evaluate
      uri = URI.join(base_url, "evaluate")
      response = http_for(uri).request(build_request(uri))
      unless response.is_a?(Net::HTTPSuccess)
        raise insufficient_credits(response) if response.code.to_i == 402

        raise Error, "fraud agent returned #{response.code}"
      end

      JSON.parse(response.body)
    rescue Net::OpenTimeout, Net::ReadTimeout => e
      raise TimeoutError, e.message
    rescue JSON::ParserError => e
      raise Error, "fraud agent returned malformed JSON: #{e.message}"
    rescue SocketError, Errno::ECONNREFUSED, Errno::EHOSTUNREACH, OpenSSL::SSL::SSLError => e
      raise Error, "fraud agent unreachable: #{e.message}"
    end

    # The payload is the contract shared with the agent: claim telemetry, the
    # three tool inputs and the extracted estimate.
    def payload
      policy = @claim.insurance_policy
      {
        claim_id: @claim.claim_number,
        incident: {
          date: @claim.incident_date,
          time: @claim.incident_time,
          location: @claim.incident_location,
          latitude: @claim.incident_latitude&.to_f,
          longitude: @claim.incident_longitude&.to_f,
          description: @claim.incident_description,
          claim_type: @claim.claim_type,
          damage_category: @claim.damage_category,
          safety_status: @claim.safety_status
        },
        policy: {
          policy_number: policy&.policy_number,
          vin: policy&.vehicle_vin,
          effective_date: policy&.effective_date,
          coverage_limit: policy&.coverage_limit&.to_f,
          deductible: policy&.deductible&.to_f
        },
        photos: @claim.claim_documents.where(mime_type: "image/jpeg").or(
          @claim.claim_documents.where(mime_type: "image/png")
        ).map do |doc|
          {
            id: doc.id,
            perceptual_hash: doc.perceptual_hash,
            captured_at: doc.exif_captured_at,
            latitude: doc.exif_latitude&.to_f,
            longitude: doc.exif_longitude&.to_f
          }
        end,
        line_items: @claim.claim_line_items.map do |item|
          {
            category: item.category,
            description: item.description,
            part_type: item.part_type,
            part_cost: item.part_cost&.to_f,
            labor_hours: item.labor_hours&.to_f,
            labor_rate: item.labor_rate&.to_f,
            amount: item.amount&.to_f
          }
        end,
        phi_present: @claim.phi_present,
        tool_inputs: {
          query_perceptual_hash_database: {
            image_hashes: @claim.claim_documents.where.not(perceptual_hash: nil).pluck(:perceptual_hash)
          },
          query_prior_loss_history: {
            policy_number: policy&.policy_number,
            vin: policy&.vehicle_vin,
            lookback_months: 36
          },
          get_regional_labor_rate_benchmarks: {
            postal_code: @claim.repair_shop&.postal_code || policy&.user&.postal_code,
            vehicle_make: policy&.vehicle_make_model_year.to_s.split(" ")[1]
          }
        }
      }
    end

    private

    # The provider's own sentence is passed through so the app can tell the user
    # the AI account is out of credits; the body is never echoed wholesale.
    def insufficient_credits(response)
      body = begin
        JSON.parse(response.body.to_s)
      rescue JSON::ParserError
        {}
      end
      body = {} unless body.is_a?(Hash)
      message = body["detail"].to_s.presence || body["message"].to_s.presence ||
                "The AI account is out of credits."
      return Error.new(message) unless body["error"].to_s == "insufficient_credits"

      InsufficientCredits.new(message)
    end

    def base_url
      self.class.base_url.to_s
    end

    def http_for(uri)
      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = uri.scheme == "https"
      http.open_timeout = OPEN_TIMEOUT
      http.read_timeout = READ_TIMEOUT
      http
    end

    def build_request(uri)
      request = Net::HTTP::Post.new(uri)
      request["Content-Type"] = "application/json"
      token = self.class.token
      request["Authorization"] = "Bearer #{token}" if token.present?
      request.body = payload.to_json
      request
    end
  end
end
