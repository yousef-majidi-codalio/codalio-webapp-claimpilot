# frozen_string_literal: true

require "net/http"
require "openssl"
require "uri"

module Ai
  # The only class that touches the network. It is deliberately dumb: build the
  # request, send it, hand back the status and body. `Ai::ChatClient` owns the
  # protocol and the error normalisation, and tests replace this object (through
  # the constructor) with an in-memory double — there is no test-only branch
  # anywhere in production code.
  class Transport
    Response = Struct.new(:status, :body, keyword_init: true)

    OPEN_TIMEOUT = 3
    READ_TIMEOUT = 30

    def post(url:, headers:, body:, open_timeout: OPEN_TIMEOUT, read_timeout: READ_TIMEOUT)
      uri = URI.parse(url)
      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = uri.scheme == "https"
      http.open_timeout = open_timeout
      http.read_timeout = read_timeout

      request = Net::HTTP::Post.new(uri)
      headers.each { |name, value| request[name] = value }
      request.body = body

      response = http.request(request)
      Response.new(status: response.code.to_i, body: response.body.to_s)
    rescue Net::OpenTimeout, Net::ReadTimeout => e
      raise Error::Timeout, "AI provider timed out: #{e.message}"
    rescue SocketError, Errno::ECONNREFUSED, Errno::EHOSTUNREACH, Errno::ECONNRESET,
           OpenSSL::SSL::SSLError => e
      raise Error::Provider, "AI provider is unreachable: #{e.message}"
    end
  end
end
