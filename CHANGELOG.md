# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-11-27

### Added

- Claude Code plugin marketplace `crossly` with the `crossly-api` plugin.
- Skills: `crossly-api-setup`, `crossly-crosspost`, `crossly-orders-sales`, `crossly-webhooks`, `crossly-embed-storefront`, `crossly-automation-recipes`, `crossly-mcp-server`.
- The `@crossly/mcp` server wired into the plugin, with the personal access token as a sensitive `userConfig` option.
- CI that validates the manifests and frontmatter, checks every `/v1/...` path against the live OpenAPI specs and every MCP tool name against the published `@crossly/mcp`, and runs `claude plugin validate`.
- Release workflow: per-skill zips plus the plugin zip, with build provenance attestations.
