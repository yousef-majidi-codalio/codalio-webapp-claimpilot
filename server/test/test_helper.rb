# frozen_string_literal: true

ENV["RAILS_ENV"] ||= "test"

require "simplecov"
SimpleCov.start "rails" do
  add_filter "/test/"
  add_filter "/config/"
  add_filter "/db/"
end

require_relative "../config/environment"
require "rails/test_help"

module ActiveSupport
  class TestCase
    # Run tests in parallel with specified workers
    parallelize(workers: :number_of_processors)

    # Each fork needs its own SimpleCov command name, and the parent must
    # collect the result, or the workers' coverage is lost.
    parallelize_setup do |worker|
      SimpleCov.command_name "#{SimpleCov.command_name}-#{worker}"
    end

    parallelize_teardown do
      result = SimpleCov.result
      # at_exit does not reliably see a ready result under fork-based
      # parallelisation, so the summary the CI gate reads is written here.
      SimpleCov::LastRun.write(
        result: result.coverage_statistics.transform_values { |stats| stats.percent.floor(2) }
      )
    end

    # Setup all fixtures in test/fixtures/*.yml for all tests in alphabetical order.
    fixtures :all
  end
end

# Shared builders for the ClaimPilot domain. Tests create their own tenant
# (organization + roles + membership) so nothing depends on development seeds.
module ClaimPilotTestHelpers
  DEFAULT_PERMISSIONS = {
    "policyholder" => %w[
      claims.index claims.show claims.store claims.update
      claim_documents.index claim_documents.show claim_documents.store claim_documents.destroy
      claim_line_items.index claim_line_items.show
      document_extractions.index document_extractions.show
      fraud_assessments.index fraud_assessments.show
      insurance_policies.index insurance_policies.show insurance_policies.update
      repair_shops.index repair_shops.show
      settlements.index settlements.show
    ],
    "adjuster" => %w[
      claims.index claims.show claims.update
      claim_documents.index claim_documents.show claim_documents.update
      claim_line_items.index claim_line_items.show claim_line_items.store
      claim_line_items.update claim_line_items.destroy
      document_extractions.index document_extractions.show document_extractions.update
      fraud_assessments.index fraud_assessments.show
      insurance_policies.index insurance_policies.show
      repair_shops.index repair_shops.show
      settlements.index settlements.show settlements.update
      stp_policy_rules.index stp_policy_rules.show
    ],
    "claims_manager" => [ "*" ]
  }.freeze

  # Installs the Rhino request context (RequestStore) the policies and scopes read.
  def with_tenant(user: nil, organization: nil)
    RequestStore.store[:rhino_current_user] = user
    RequestStore.store[:rhino_organization] = organization
    yield
  ensure
    RequestStore.store[:rhino_current_user] = nil
    RequestStore.store[:rhino_organization] = nil
  end

  def build_organization(slug: "org-#{SecureRandom.hex(4)}", name: "Test Org")
    Organization.create!(name: name, slug: slug)
  end

  def build_role(slug)
    Role.find_or_create_by!(slug: slug) { |role| role.name = slug.humanize }
  end

  def build_user(email: "user-#{SecureRandom.hex(6)}@example.com", name: "Test User",
                 password: "password", **attributes)
    User.create!(email: email, name: name, password: password, first_name: name.split(" ").first,
                 last_name: name.split(" ").last, phi_certified: false, **attributes)
  end

  # Creates the role layer (OrgRolePermission) for an organization + role.
  def grant_permissions(organization, role, permissions = nil)
    permissions ||= DEFAULT_PERMISSIONS.fetch(role.slug, [])
    record = OrgRolePermission.find_or_initialize_by(organization: organization, role: role)
    record.permissions = permissions
    record.save!
    record
  end

  def add_membership(user, organization, role_slug, permissions: nil)
    role = build_role(role_slug)
    grant_permissions(organization, role, permissions)
    UserRole.find_or_create_by!(user: user, organization: organization, role: role)
  end

  def build_policy(organization:, user:, policy_number: "POL-#{SecureRandom.hex(3)}",
                   vehicle_vin: "1HGCR2F83HA120491", status: "active", deductible: 500,
                   payment_method_label: "Visa ending 4242", **attributes)
    InsurancePolicy.create!(
      organization_id: organization.id,
      user_id: user&.id,
      policy_number: policy_number,
      vehicle_vin: vehicle_vin,
      vehicle_make_model_year: "2022 Honda Civic Sedan",
      coverage_limit: 50_000,
      deductible: deductible,
      status: status,
      effective_date: Date.current - 1.year,
      expiration_date: Date.current + 1.year,
      payment_method_type: "visa",
      payment_method_label: payment_method_label,
      payment_method_expires: "08/2028",
      payment_method_verified: true,
      stp_consent: true,
      **attributes
    )
  end

  def build_repair_shop(organization:, name: "Shop #{SecureRandom.hex(2)}",
                        certification_status: "Active", accepts_rtp: true,
                        payout_account_token: "acct_tok_test", hourly_labor_rate: 60.0, **attributes)
    RepairShop.create!(
      organization_id: organization.id,
      name: name,
      partner_code: "RS-#{SecureRandom.random_number(900) + 100}",
      certification_number: "CERT-#{SecureRandom.hex(3)}",
      certification_status: certification_status,
      city: "San Francisco",
      state: "CA",
      postal_code: "94103",
      accepts_rtp: accepts_rtp,
      payout_account_token: payout_account_token,
      hourly_labor_rate: hourly_labor_rate,
      **attributes
    )
  end

  def build_claim(organization:, policy:, user:, incident_date: Date.current - 1,
                  status: "draft", **attributes)
    Claim.create!(
      organization_id: organization.id,
      insurance_policy_id: policy.id,
      user_id: user.id,
      incident_date: incident_date,
      incident_time: "09:30",
      incident_location: "1 Market St, San Francisco, CA",
      incident_description: "Low-speed rear-end collision while stopped at a traffic light, " \
                            "denting the rear bumper cover.",
      claim_type: "windshield",
      damage_category: "glass",
      safety_status: "safe_no_injury",
      status: status,
      **attributes
    )
  end

  def build_estimate_document(claim, text:, document_type: "repair_estimate",
                              mime_type: "application/pdf", **attributes)
    ClaimDocument.create!(
      organization_id: claim.organization_id,
      claim_id: claim.id,
      document_type: document_type,
      file_name: "estimate-#{SecureRandom.hex(3)}.pdf",
      file_url: "https://example.test/estimate.pdf",
      file_size: 120_000,
      mime_type: mime_type,
      extracted_text: text,
      **attributes
    )
  end

  # An unsaved claim, for validating rejected input without raising.
  def unsaved_claim(organization:, policy:, user: nil, **attributes)
    Claim.new(
      organization_id: organization.id,
      insurance_policy_id: policy.id,
      user_id: (user || policy.user_id),
      incident_date: attributes.delete(:incident_date) || Date.current - 1,
      incident_location: "1 Market St, San Francisco, CA",
      incident_description: "Low-speed rear-end collision while stopped at a traffic light.",
      claim_type: "windshield",
      damage_category: "glass",
      **attributes
    )
  end

  def estimate_text(vin: "1HGCR2F83HA120491", total: "1250.00", tax: "78.40")
    <<~ESTIMATE
      FACILITY: Test Collision Center
      VIN: #{vin}
      SALES TAX: #{tax}
      TOTAL: #{total}
      PART | OEM | FW02455 | OEM windshield with rain sensor | 852.00 | 0 | 0 | 0
      LABOR | | | Windshield replacement and calibration | 0 | 2.0 | 95.00 | 0
      PAINT | | | Urethane and moulding kit | 0 | 0 | 0 | 129.60
    ESTIMATE
  end

  # Temporarily swaps the fraud agent adapter for a double (minitest 6 dropped
  # `minitest/mock`, so the singleton methods are replaced directly and always
  # restored).
  def with_fraud_agent(configured:, evaluate:)
    client = FraudScoring::Client
    original_configured = client.method(:configured?)
    original_evaluate = client.method(:evaluate)

    client.define_singleton_method(:configured?) { configured }
    client.define_singleton_method(:evaluate) { |claim| evaluate.call(claim) }

    yield
  ensure
    client.define_singleton_method(:configured?, original_configured)
    client.define_singleton_method(:evaluate, original_evaluate)
  end

  # --- AI provider double -------------------------------------------------
  #
  # The tests never call a live model. `with_ai_provider` sets the three
  # documented environment names and replaces the single network object
  # (`Ai::Transport#post`) with an in-memory double, so the real ChatClient,
  # prompt loading and schema validation all run unchanged. Nothing in the
  # production code knows a test is running.

  AI_ENV_NAMES = %w[APP_AI_BASE_URL APP_AI_API_KEY APP_AI_MODEL].freeze

  def with_ai_provider(content: nil, body: nil, status: 200, raise_error: nil,
                       configured: true)
    previous = AI_ENV_NAMES.index_with { |name| ENV[name] }
    if configured
      ENV["APP_AI_BASE_URL"] = "https://ai.example.test/v1"
      ENV["APP_AI_API_KEY"] = "test-api-key"
      ENV["APP_AI_MODEL"] = "test-model-alias"
    else
      AI_ENV_NAMES.each { |name| ENV.delete(name) }
    end

    payload = body || JSON.generate(
      "choices" => [ { "message" => { "content" => json_content(content) } } ]
    )
    requests = []
    transport = Ai::Transport
    original_post = transport.instance_method(:post)
    transport.define_method(:post) do |url:, headers:, body: nil, **options|
      requests << { url: url, headers: headers, body: body, options: options }
      raise raise_error if raise_error

      Ai::Transport::Response.new(status: status, body: payload)
    end

    yield requests
  ensure
    transport.define_method(:post, original_post)
    previous.each { |name, value| value.nil? ? ENV.delete(name) : ENV[name] = value }
  end

  def json_content(content)
    case content
    when nil then "{}"
    when String then content
    else JSON.generate(content)
    end
  end

  # A schema-valid Document Extraction reply. Every value is a project fixture:
  # the OCR text in `estimate_text` reconciled to the cent.
  def estimate_extraction(vin: "1HGCR2F83HA120491", total: 1250.0, tax: 78.4,
                          confidence: 0.97, contains_phi: false,
                          classification: "repair_estimate", items: nil,
                          status: "success", flags: [])
    items ||= [
      { "line_number" => 1, "category" => "parts", "part_number" => "FW02455",
        "part_type" => "oem", "description" => "OEM windshield with rain sensor",
        "part_cost" => 852.0, "labor_hours" => 0, "labor_rate" => 0, "labor_cost" => 0,
        "confidence_score" => 0.98 },
      { "line_number" => 2, "category" => "labor", "part_number" => nil,
        "part_type" => "not_applicable",
        "description" => "Windshield replacement and calibration",
        "part_cost" => 0, "labor_hours" => 2.0, "labor_rate" => 95.0, "labor_cost" => 190.0,
        "confidence_score" => 0.96 },
      { "line_number" => 3, "category" => "paint_materials", "part_number" => nil,
        "part_type" => "not_applicable", "description" => "Urethane and moulding kit",
        "part_cost" => 129.6, "labor_hours" => 0, "labor_rate" => 0, "labor_cost" => 0,
        "confidence_score" => 0.95 }
    ]

    {
      "document_classification" => classification,
      "extracted_vin" => vin,
      "vin_match_status" => "match",
      "repair_facility" => { "facility_name" => "Test Collision Center",
                             "certified_partner" => true, "address" => nil, "phone" => nil,
                             "tax_id_or_license" => nil },
      "line_items" => items,
      "financial_totals" => {
        "parts_total" => 852.0, "labor_total" => 190.0, "paint_materials_total" => 129.6,
        "sales_tax" => tax, "deductible" => 0.0, "gross_total" => total,
        "calculated_total" => total, "reconciliation_variance" => 0.0,
        "mathematically_reconciled" => true
      },
      "composite_confidence" => confidence,
      "extraction_status" => status,
      "contains_phi" => contains_phi,
      "adjudication_flags" => flags,
      "field_confidence_scores" => { "extracted_vin" => 0.99, "gross_total" => 0.97 }
    }
  end

  # Runs the extraction pipeline with the provider stubbed.
  def parse_estimate(document, extraction: nil, **options)
    content = extraction || estimate_extraction(**options)
    with_ai_provider(content: content) { DocumentParsing::Pipeline.call(document) }
  end

  # A complete STP-eligible claim: policy + claim + parsed estimate.
  def build_stp_ready_claim(organization:, user:, deductible: 500)
    policy = build_policy(organization: organization, user: user, deductible: deductible,
                          payment_method_label: "Visa ending 4242")
    shop = build_repair_shop(organization: organization)
    claim = build_claim(organization: organization, policy: policy, user: user,
                        repair_shop_id: shop.id)
    claim.update_columns(fraud_score: 12, risk_tier: "low")
    document = build_estimate_document(claim, text: estimate_text)
    parse_estimate(document)
    claim.reload
    [ claim, policy, shop ]
  end
end

class ActiveSupport::TestCase
  include ClaimPilotTestHelpers
end

# Helpers shared by the request tests.
module ApiTestHelpers
  def json_body
    JSON.parse(response.body)
  end

  def login_and_get_token(email, password = "password")
    post "/api/auth/login", params: { email: email, password: password }.to_json,
                            headers: { "Content-Type" => "application/json" }
    assert_response :ok
    json_body["token"]
  end

  def auth_headers(token)
    { "Authorization" => "Bearer #{token}", "Content-Type" => "application/json" }
  end

  def post_json(path, params, token)
    post path, params: params.to_json, headers: auth_headers(token)
  end
end

class ActionDispatch::IntegrationTest
  include ApiTestHelpers
end
