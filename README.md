# Crossly skills for Claude Code

[![ci](https://github.com/crossly-dev/crossly-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/crossly-dev/crossly-skills/actions/workflows/ci.yml) [![release](https://github.com/crossly-dev/crossly-skills/actions/workflows/release.yml/badge.svg)](https://github.com/crossly-dev/crossly-skills/actions/workflows/release.yml) [![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Agent Skills that teach [Claude Code](https://claude.com/claude-code) how to build on **[Crossly](https://crossly.net)**, the multi-marketplace crossposting platform for resellers: list once, sell on Poshmark, eBay, Mercari, Depop, Etsy, Grailed, Vinted, Whatnot, Shopify and more.

This repository is both a Claude Code **plugin marketplace** and the plugin it lists. Each skill loads by itself when you ask Claude to work on Crossly, and every endpoint, SDK call, scope and event name in it comes from the public OpenAPI specs, `@crossly/sdk` and `@crossly/mcp`. CI re-checks the paths and tool names against the live API every week.

## Install

```
/plugin marketplace add crossly-dev/crossly-skills
/plugin install crossly-api@crossly
```

Then describe what you want ("crosspost this item to Poshmark and eBay", "verify Crossly webhooks in this Express app", "put my Crossly listings on my Squarespace site") and the matching skill fires.

When you enable the plugin, Claude Code asks for a **Crossly personal access token** (`pat`). It is stored in your system's secure storage and handed to the bundled MCP server as `CROSSLY_PAT`, so Claude can also act on your store directly. Mint it under Settings → API & webhooks with only the scopes you want the agent to have. Leave it empty if you only want the skills; the MCP server then won't start.

## Skills

| Skill | What it does |
|---|---|
| **crossly-api-setup** | Choose the seller API or the buyer API, the client (`@crossly/sdk`, `@crossly/buyer-sdk`, Python `crossly`, HTTP) and the credential (`crossly_pat_…`, OAuth access token, `crossly_pk_…`); base URLs and the sandbox, scopes, the OAuth + PKCE flow, pagination, the error envelope and `correlationId`, idempotency keys, rate limits and `Retry-After`, money units. |
| **crossly-crosspost** | `POST /v1/listings` with `platforms` and `data`, reading `jobs`, `skipped` and `warnings`, polling `platformListings` until each platform is live or failed, then `PATCH` / `DELETE` and the bulk endpoints. Package-weight rules per marketplace. |
| **crossly-orders-sales** | `GET /v1/orders` (with `updatedSince`) and `GET /v1/sales`, line items, addresses and money fields, submitting tracking, and the order webhooks that replace polling. |
| **crossly-webhooks** | `Crossly-Signature: t=…,v1=…` verification on the raw body, constant-time, 300 s tolerance; `verifyWebhook` in TypeScript and Python, a hand-rolled verifier, registering and testing endpoints, retries and deduplication. |
| **crossly-embed-storefront** | `@crossly/embed` custom elements with a `crossly_pk_…` publishable key: minting and origin-locking the key, attributes, styling, events. |
| **crossly-automation-recipes** | Write a recipe against `https://crossly.net/schemas/automation-recipe-v1.json`, validate it offline and against the live catalog, import it paused. |
| **crossly-mcp-server** | Set up `@crossly/mcp` in any MCP client, pick scopes, and use its tools safely (idempotency keys, confirming money-moving actions). |

## Other agents

Cursor, GitHub Copilot, Windsurf, Cline, Gemini CLI, Zed and Aider rule files with the same ground rules live in [crossly-dev/crossly-ai-rules](https://github.com/crossly-dev/crossly-ai-rules). Each skill folder also works on its own: drop it into `.claude/skills/`, or upload the zip from a [release](https://github.com/crossly-dev/crossly-skills/releases) to claude.ai.

## Develop

```bash
node scripts/validate.mjs            # manifests and frontmatter
node scripts/validate.mjs --online   # + every /v1 path against the live specs, every MCP tool name against @crossly/mcp
claude plugin validate .             # Claude Code's own validator
claude --plugin-dir .                # try the plugin without installing it
```

## Releases

Tagging `v*` builds one zip per skill and a zip of the whole plugin, attaches them to a GitHub Release, and records signed build provenance. Verify a download with:

```bash
gh attestation verify crossly-webhooks.zip --repo crossly-dev/crossly-skills
```

## Reference

- Docs: https://crossly.net/docs
- OpenAPI: https://crossly.net/openapi/seller.json · https://crossly.net/openapi/buyer.json
- Playground (webhook signatures, token inspector, recipe validator): https://crossly-dev.github.io/crossly-playground/

## License

[MIT](LICENSE)
