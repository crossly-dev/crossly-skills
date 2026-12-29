# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Reworded every skill to describe a marketplace account by its state (working, needs reconnecting, not connected) and to point to the Crossly app, instead of explaining how an account is linked.
- Skills that need tools outside the hosted server's default list now say which `?toolsets=` to enable.
- Removed the "official integration" badge; added an "AI models used" section to the README.

## [0.3.0] - 2026-12-01

### Added

- Five skills for running a store through the Crossly MCP server, for 38 in total: `crossly-setup`, `crossly-crosspost-listing`, `crossly-daily-sales-report`, `crossly-handle-offers`, `crossly-stock-fix`.
- `scripts/validate.mjs --online` checks every MCP tool name quoted in those skills against the published `@crossly/mcp`.

## [0.2.0] - 2026-11-29

### Added

- 26 new skills, for 33 in total: `crossly-api-conventions`, `crossly-inventory`, `crossly-bulk-operations`, `crossly-imports-sync`, `crossly-catalog-lookup`, `crossly-ai-listing-tools`, `crossly-listing-overrides`, `crossly-marketplace-connections` (with a per-platform reference in `platforms.md`), `crossly-pricing-offers`, `crossly-inbox-messages`, `crossly-shipping-labels`, `crossly-returns-refunds`, `crossly-analytics-profit`, `crossly-payouts-billing`, `crossly-workflows`, `crossly-activity-log`, `crossly-storefront-shop`, `crossly-customers-integrations`, `crossly-wholesale`, `crossly-ads`, `crossly-team-stores`, `crossly-oauth-apps`, `crossly-sandbox-testing`, `crossly-cli`, `crossly-buyer-api`, `crossly-buyer-shopping-agent`.
- `scripts/validate.mjs` rejects descriptions a strict YAML parser would misread (": " or " #"), which made the skills CLI skip a skill.
- README: install with `npx skills add crossly-dev/crossly-skills` (skills.sh) or the Claude Code plugin marketplace; skills grouped by area.

### Changed

- `crossly-api-setup`: the SDKs now accept Atlas OAuth access tokens (JWTs) (`@crossly/sdk` 0.3.0, `@crossly/buyer-sdk` 0.2.0); `totalPages` (not `pages`); the full rate-limit ladder; every scope a third-party app can never request; `X-Storefront-Id` / `storefrontId`; Python clients install from GitHub until they are on PyPI; `buyer:checkout:write` is the one buyer scope that completes a purchase.
- `crossly-crosspost`: every platform id the API accepts, image caps from the integrations, the `listing.published` / `listing.publish_failed` webhooks, a polling loop that also ends when a publish creates no platform row, and corrected warning vs refusal codes.
- `crossly-orders-sales`: verified query parameters, statuses and fields (buyer name and phone live inside `buyerAddress`), order sub-resources, `bulk-mark-shipped`, and the `fulfillment:write` / `orders:write` / `orders:refund` split.
- `crossly-webhooks`: `rotate-secret`, re-enabling with `PATCH`, chat destination kinds, the event catalog endpoint and the SSE stream; the catalog has over 260 events.
- `crossly-automation-recipes`: rules endpoints (import and validate-recipe included) are deprecated since 2026-11-27 and work until 2027-03-01; points to `crossly-workflows`.
- `crossly-mcp-server`: `@crossly/mcp` 0.3.0, JWT tokens and `CROSSLY_STOREFRONT_ID`.

## [0.1.0] - 2026-11-27

### Added

- Claude Code plugin marketplace `crossly` with the `crossly-api` plugin.
- Skills: `crossly-api-setup`, `crossly-crosspost`, `crossly-orders-sales`, `crossly-webhooks`, `crossly-embed-storefront`, `crossly-automation-recipes`, `crossly-mcp-server`.
- The `@crossly/mcp` server wired into the plugin, with the personal access token as a sensitive `userConfig` option.
- CI that validates the manifests and frontmatter, checks every `/v1/...` path against the live OpenAPI specs and every MCP tool name against the published `@crossly/mcp`, and runs `claude plugin validate`.
- Release workflow: per-skill zips plus the plugin zip, with build provenance attestations.
