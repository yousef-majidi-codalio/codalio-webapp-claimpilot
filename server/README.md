# README

This README would normally document whatever steps are necessary to get the

## Ruby version

Ruby **3.4.13 or newer** (see `.ruby-version`). Earlier 3.4 patch levels are
affected by CVE-2026-132825 (RCE in regexp/string handling) and are rejected by
`bundle exec brakeman` (Ruby2Shell check), so `Dockerfile` (`ARG RUBY_VERSION`)
and `config/deploy.yml` must be kept in sync with `.ruby-version` whenever the
interpreter is bumped.

application up and running.

Things you may want to cover:

* Ruby version

* System dependencies

* Configuration

* Database creation

* Database initialization

* How to run the test suite

* Services (job queues, cache servers, search engines, etc.)

* Deployment instructions

* ...
