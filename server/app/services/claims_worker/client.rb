# frozen_string_literal: true

require "erb"
require "json"
require "net/http"

module ClaimsWorker
  # HTTP adapter for the Python claims processing worker
  # (`.codalio/service-plan.json`, part `claims-worker`).
  #
  # The worker parses uploaded documents, scores the claim with the fraud agent,
  # applies the straight-through auto-approval rules and releases stale claim
  # locks at shift end. It is addressed by CLAIMS_WORKER_URL and protected by the
  # shared APP_SERVICE_TOKEN.
  #
  # Like FraudScoring::Client this adapter never swallows a failure: a timeout,
  # a connection error or a non-2xx answer raises, so the caller decides whether
  # to retry, fall back to the in-app pipeline or surface the problem.
  class Client
    OPEN_TIMEOUT = 5
    READ_TIMEOUT = 60

    class Error < StandardError; end
    class TimeoutError < Error; end
    class ConfigurationError < Error; end

    # The only place that touches the network, kept behind one seam so tests can
    # substitute a double instead of calling a running service.
    class Http
      Reply = Struct.new(:code, :body, keyword_init: true)

      def post(url, body:, headers: {})
        perform(url) do |http, uri|
          request = Net::HTTP::Post.new(uri)
          headers.each { |name, value| request[name] = value }
          request["Content-Type"] = "application/json"
          request.body = body.to_json
          http.request(request)
        end
      end

      def get(url, headers: {})
        perform(url) do |http, uri|
          request = Net::HTTP::Get.new(uri)
          headers.each { |name, value| request[name] = value }
          http.request(request)
        end
      end

      private

      def perform(url)
        uri = URI.join(url, "")
        http = Net::HTTP.new(uri.host, uri.port)
        http.use_ssl = uri.scheme == "https"
        http.open_timeout = OPEN_TIMEOUT
        http.read_timeout = READ_TIMEOUT
        response = yield(http, uri)
        Reply.new(code: response.code.to_i, body: response.body)
      end
    end

    def self.configured?
      base_url.present?
    end

    def self.base_url
      ENV["CLAIMS_WORKER_URL"].to_s
    end

    # The shared service token, sent as `Authorization: Bearer …`.
    def self.token
      ENV["APP_SERVICE_TOKEN"].presence
    end

    def self.submit(claim)
      new.submit(claim)
    end

    def initialize(http: nil)
      @http = http || Http.new
    end

    # Queues the claim and answers the worker's job resource (queued or done).
    def submit(claim)
      submit_payload(payload_for(claim))
    end

    def submit_payload(payload)
      request(:post, "/internal/jobs", payload)
    end

    def job(job_id)
      request(:get, "/internal/jobs/#{ERB::Util.url_encode(job_id.to_s)}")
    end

    def release_stale_locks(force: false)
      request(:post, "/internal/locks/release_stale", { force: force })
    end

    # The job payload the worker expects: claim telemetry, the policy, the
    # incident, every document with its OCR text and the active STP rules.
    def payload_for(claim)
      policy = claim.insurance_policy
      rules = StpPolicyRule.where(organization_id: claim.organization_id, is_active: true)
                           .order(:max_claim_amount)
      {
        claim: {
          claim_id: claim.claim_number,
          total_claimed_amount: claim.total_claimed_amount&.to_f,
          claim_type: claim.claim_type,
          damage_category: claim.damage_category,
          phi_present: claim.phi_present == true
        },
        policy: {
          policy_number: policy&.policy_number,
          vin: policy&.vehicle_vin,
          vehicle_make_model_year: policy&.vehicle_make_model_year,
          effective_date: policy&.effective_date,
          expiration_date: policy&.expiration_date,
          status: policy&.status
        },
        incident: {
          date: claim.incident_date,
          time: claim.incident_time,
          location: claim.incident_location,
          latitude: claim.incident_latitude&.to_f,
          longitude: claim.incident_longitude&.to_f,
          description: claim.incident_description,
          claim_type: claim.claim_type,
          damage_category: claim.damage_category,
          required_output_schema_keys: {
            instruction: "All 3 tool results are already provided in tool_results. Do NOT emit tool_calls; return the final JSON object immediately with ONLY these exact keys and enum values.",
            claim_id: claim.claim_number.to_s,
            composite_score: "integer 0..100",
            risk_tier: "enum: low | medium | high",
            stp_recommendation: "enum: stp_eligible | manual_review_required | siu_escalation_recommended",
            stp_disqualification_reasons: "array of strings",
            explainability_flags: "array of objects with required keys {code, severity, message, evidence} where code MUST be one of: EXIF_TIMESTAMP_ANOMALY, EXIF_LOCATION_ANOMALY, DUPLICATE_PHOTO_MATCH, LABOR_RATE_INFLATED, ESTIMATE_MATH_MISMATCH, RECENT_POLICY_INCEPTION, HIGH_LOSS_FREQUENCY, PRIOR_SIU_FLAG, VIN_MISMATCH, LOW_EXTRACTION_CONFIDENCE, BODILY_INJURY_PHI_PRESENT, CLAIM_AMOUNT_EXCEEDS_THRESHOLD, NARRATIVE_DAMAGE_CONTRADICTION and severity MUST be one of: info, warning, critical",
            feature_contributions: {
              photo_metadata_score: "number 0..100",
              duplicate_hash_score: "number 0..100",
              estimate_heuristic_score: "number 0..100",
              policy_history_score: "number 0..100",
              narrative_consistency_score: "number 0..100"
            },
            evaluation_summary: "string",
            recommended_action: "enum: auto_approve | route_to_adjuster | refer_to_siu"
          }
        },
        documents: claim.claim_documents.map do |document|
          {
            id: document.id,
            document_type: document.document_type,
            mime_type: document.mime_type,
            is_phi: document.is_phi,
            text: document.extracted_text,
            perceptual_hash: document.perceptual_hash
          }
        end,
        photos: claim.claim_documents.where.not(perceptual_hash: nil).map do |document|
          {
            id: document.id,
            perceptual_hash: document.perceptual_hash,
            captured_at: document.exif_captured_at,
            latitude: document.exif_latitude&.to_f,
            longitude: document.exif_longitude&.to_f
          }
        end,
        tool_inputs: {
          get_regional_labor_rate_benchmarks: {
            postal_code: claim.repair_shop&.postal_code || policy&.user&.postal_code,
            vehicle_make: policy&.vehicle_make_model_year.to_s.split(" ")[1]
          }
        },
        stp_rules: rules.map do |rule|
          {
            rule_code: rule.rule_code,
            max_claim_amount: rule.max_claim_amount&.to_f,
            max_fraud_score: rule.max_fraud_score,
            allowed_claim_types: rule.allowed_claim_types
          }
        end
      }
    end

    private

    def request(verb, path, body = nil)
      url = self.class.base_url
      raise ConfigurationError, "CLAIMS_WORKER_URL is not configured" if url.blank?

      reply =
        if verb == :post
          @http.post(join(url, path), body: body || {}, headers: headers)
        else
          @http.get(join(url, path), headers: headers)
        end

      raise Error, "claims worker returned #{reply.code}" unless (200..299).cover?(reply.code)

      JSON.parse(reply.body.to_s)
    rescue Net::OpenTimeout, Net::ReadTimeout => e
      raise TimeoutError, e.message
    rescue JSON::ParserError => e
      raise Error, "claims worker returned malformed JSON: #{e.message}"
    rescue SocketError, Errno::ECONNREFUSED, Errno::EHOSTUNREACH, OpenSSL::SSL::SSLError => e
      raise Error, "claims worker unreachable: #{e.message}"
    end

    def join(base, path)
      "#{base.to_s.chomp('/')}#{path}"
    end

    def headers
      token = self.class.token
      token.present? ? { "Authorization" => "Bearer #{token}" } : {}
    end
  end
end
