# frozen_string_literal: true

require "test_helper"

# The main application's client for the Python claims-worker service.
#
# Every HTTP call is served by a double, so no test ever needs a running
# service. What is asserted is the contract the worker actually implements:
# `CLAIMS_WORKER_URL`, `Authorization: Bearer $APP_SERVICE_TOKEN`, the job
# payload shape and the failure behaviour.
class ClaimsWorkerClientTest < ActiveSupport::TestCase
  FakeHttp = Struct.new(:code, :body, :calls, keyword_init: true) do
    def initialize(code: 200, body: "{}")
      super(code: code, body: body, calls: [])
    end

    def post(url, body:, headers: {})
      calls << { verb: :post, url: url, body: body, headers: headers }
      ClaimsWorker::Client::Http::Reply.new(code: self[:code], body: self[:body])
    end

    def get(url, headers: {})
      calls << { verb: :get, url: url, headers: headers }
      ClaimsWorker::Client::Http::Reply.new(code: self[:code], body: self[:body])
    end
  end

  setup do
    @organization = build_organization
    @user = build_user
    @policy = build_policy(organization: @organization, user: @user)
    @claim = build_claim(organization: @organization, policy: @policy, user: @user)
    build_estimate_document(@claim, text: estimate_text)
    StpPolicyRule.create!(
      organization_id: @organization.id, rule_code: "BUMPER-2000",
      rule_name: "Bumper cap", max_claim_amount: 2000, max_fraud_score: 29,
      allowed_claim_types: [ "bumper_dent" ], is_active: true
    )
    @previous_url = ENV["CLAIMS_WORKER_URL"]
    @previous_token = ENV["APP_SERVICE_TOKEN"]
    ENV["CLAIMS_WORKER_URL"] = "http://claims-worker.test:8000"
    ENV["APP_SERVICE_TOKEN"] = "shared-service-token"
  end

  teardown do
    ENV["CLAIMS_WORKER_URL"] = @previous_url
    ENV["APP_SERVICE_TOKEN"] = @previous_token
  end

  test "the worker is only configured when CLAIMS_WORKER_URL is set" do
    assert ClaimsWorker::Client.configured?

    ENV["CLAIMS_WORKER_URL"] = nil
    assert_not ClaimsWorker::Client.configured?
  end

  test "submitting a claim posts the job payload with the shared bearer token" do
    http = FakeHttp.new(body: { id: "job-1", status: "queued" }.to_json)

    result = ClaimsWorker::Client.new(http: http).submit(@claim)

    assert_equal "job-1", result["id"]
    call = http.calls.first
    assert_equal :post, call[:verb]
    assert_equal "http://claims-worker.test:8000/internal/jobs", call[:url]
    assert_equal "Bearer shared-service-token", call[:headers]["Authorization"]
    assert_equal @claim.claim_number, call[:body][:claim][:claim_id]
    assert_equal @policy.vehicle_vin, call[:body][:policy][:vin]
    assert_equal 1, call[:body][:documents].size
    assert_equal "repair_estimate", call[:body][:documents].first[:document_type]
    assert_equal "BUMPER-2000", call[:body][:stp_rules].first[:rule_code]
  end

  test "a job can be read back by id" do
    http = FakeHttp.new(body: { id: "job-9", status: "completed" }.to_json)

    result = ClaimsWorker::Client.new(http: http).job("job-9")

    assert_equal "completed", result["status"]
    assert_equal "http://claims-worker.test:8000/internal/jobs/job-9", http.calls.first[:url]
    assert_equal :get, http.calls.first[:verb]
  end

  test "the shift-end release is delegated to the worker" do
    http = FakeHttp.new(body: { released: 2 }.to_json)

    result = ClaimsWorker::Client.new(http: http).release_stale_locks(force: true)

    assert_equal 2, result["released"]
    assert_equal "http://claims-worker.test:8000/internal/locks/release_stale",
                 http.calls.first[:url]
    assert_equal({ force: true }, http.calls.first[:body])
  end

  test "a non-2xx answer raises so the caller can react" do
    http = FakeHttp.new(code: 503, body: "{}")

    assert_raises(ClaimsWorker::Client::Error) do
      ClaimsWorker::Client.new(http: http).submit(@claim)
    end
  end

  test "an unconfigured client refuses to call out" do
    ENV["CLAIMS_WORKER_URL"] = nil

    assert_raises(ClaimsWorker::Client::ConfigurationError) do
      ClaimsWorker::Client.new(http: FakeHttp.new).submit(@claim)
    end
  end

  test "the job is a no-op without the service configured" do
    ENV["CLAIMS_WORKER_URL"] = nil

    assert_not ClaimsWorkerJob.perform_now(@claim.id)
  end

  test "the job submits the claim when the service is configured" do
    submitted = []
    client = ClaimsWorker::Client
    original = client.method(:submit)
    client.define_singleton_method(:submit) { |claim| submitted << claim.claim_number }
    begin
      assert ClaimsWorkerJob.perform_now(@claim.id)
    ensure
      client.define_singleton_method(:submit, original)
    end
    assert_equal [ @claim.claim_number ], submitted
  end

  test "escalating a claim queues the worker review when the service is configured" do
    claim = @claim
    # Bodily injury documentation always disqualifies STP, whatever the estimate
    # totals the extraction pipeline recomputes.
    claim.update_columns(phi_present: true, status: "submitted")
    enqueued = []
    job = ClaimsWorkerJob
    original = job.method(:perform_later)
    job.define_singleton_method(:perform_later) { |id| enqueued << id }
    begin
      Claims::Pipeline.call(claim, user: @user)
    ensure
      job.define_singleton_method(:perform_later, original)
    end

    assert_equal [ claim.id ], enqueued
  end
end
