<p align="center">
  <a href="https://crossly.net"><img src="https://crossly.net/logo.png" alt="Crossly" height="64"></a>
</p>

<h1 align="center">Crossly Agent Skills</h1>

<p align="center">Agent Skills and a Claude Code plugin marketplace that teach AI agents how to build on and operate Crossly.</p>

<p align="center">
  <a href="https://github.com/crossly-dev/crossly-skills/actions/workflows/ci.yml"><img src="https://github.com/crossly-dev/crossly-skills/actions/workflows/ci.yml/badge.svg" alt="ci" height="20"></a> <a href="https://github.com/crossly-dev/crossly-skills/actions/workflows/release.yml"><img src="https://github.com/crossly-dev/crossly-skills/actions/workflows/release.yml/badge.svg" alt="release" height="20"></a> <a href="https://github.com/crossly-dev/crossly-skills/blob/main/LICENSE"><img src="https://img.shields.io/github/license/crossly-dev/crossly-skills" alt="License" height="20"></a>
</p>

<p align="center">
  <a href="https://crossly.net/docs">Docs</a> ·
  <a href="https://crossly.net/docs/mcp-agent">Guide</a> ·
  <a href="https://crossly.net/register">Free account</a> ·
  <a href="https://github.com/crossly-dev">All Crossly repos</a>
</p>

Agent Skills that teach Claude Code, Cursor, Codex, Gemini CLI and any other [Agent Skills](https://www.skills.sh/crossly-dev/crossly-skills) client how to build on and operate **[Crossly](https://crossly.net)**, the multi-marketplace crosslisting platform for resellers: list once, sell on Poshmark, eBay, Mercari, Depop, Etsy, Grailed, Vinted, Whatnot, Shopify and dozens more.

38 focused skills. Five run a store day to day through the Crossly MCP server; the other 33 cover the public API end to end: inventory, crossposting, bulk jobs, imports, pricing and offers, the inbox, orders, shipping labels, returns, analytics and net profit, marketplace connections with a per-platform reference, workflows, teams and stores, OAuth apps, the sandbox, the CLI and MCP server, and the buyer API for shopping agents. Every endpoint, SDK call, scope and event name comes from the public OpenAPI specs, `@crossly/sdk`, `@crossly/mcp` and the API's own validation rules. CI re-checks every `/v1/...` path and MCP tool name against the live API every week.

New to Crossly? [Create an account](https://crossly.net/register), then mint a personal access token under Settings → API & developers → Personal Access Tokens. Full documentation: [crossly.net/docs](https://crossly.net/docs).

## Quick start

Any Agent Skills client ([skills.sh](https://www.skills.sh/crossly-dev/crossly-skills)):

```bash
npx skills add crossly-dev/crossly-skills
```

Claude Code, as a plugin from this repository's marketplace (it also wires the Crossly MCP server):

```
/plugin marketplace add crossly-dev/crossly-skills
/plugin install crossly-api@crossly
```

Then describe what you want ("crosspost this item to Poshmark and eBay", "verify Crossly webhooks in this Express app", "buy the cheapest label for every unshipped order", "why did my Mercari delist fail?") and the matching skill loads.

When you enable the plugin, Claude Code asks for a **Crossly personal access token** (`pat`). It is stored in your system's secure storage and handed to the bundled MCP server as `CROSSLY_PAT`, so Claude can also act on your store directly. Mint it under Settings → API & developers → Personal Access Tokens with only the scopes you want the agent to have. Leave it empty if you only want the skills; the MCP server then won't start.

## Skills

**All in one:** [`skills/crossly`](skills/crossly/SKILL.md) is every skill below in a single skill. Its SKILL.md is an index, and each guide is bundled under `references/` and loaded only when the task needs it. Install that one skill to get them all.

**Run your store (through the MCP server)**

| Skill | What it does |
|---|---|
| **crossly-setup** | Add the hosted MCP server (`https://crossly.net/mcp`, OAuth) or `npx @crossly/mcp`, confirm the connection, check every marketplace's health and connect the missing ones. |
| **crossly-crosspost-listing** | Find an item, preflight the chosen marketplaces, fill required fields, confirm, crosspost one or many, report each result. |
| **crossly-daily-sales-report** | Today's checklist, sales, revenue and net profit, the split by marketplace, and what needs a decision (failed delists, orders to ship). Read-only. |
| **crossly-handle-offers** | Storefront and marketplace offers checked against each listing's floor, a suggested accept/counter/decline, sent only on approval. |
| **crossly-stock-fix** | Failed delists after a sale, marketplace drift, held units still listed, recounts, channel caps and buffers, source-store resync. |

**Start here (building on the API)**

| Skill | What it does |
|---|---|
| **crossly-api-setup** | Seller vs buyer API, the right client (`@crossly/sdk`, `@crossly/buyer-sdk`, Python, HTTP) and credential (`crossly_pat_…`, OAuth JWT, `crossly_pk_…`), base URLs, scopes, the first call. |
| **crossly-api-conventions** | Page and cursor pagination, the error envelope and the common error codes, idempotency keys, per-plan rate limits, deprecation headers, money units. |
| **crossly-sandbox-testing** | The sandbox environment, test tokens, simulated marketplaces, orders and failures, webhook test fires. |
| **crossly-cli** | `@crossly/cli`: login, a generated command for every API endpoint (over 3,000), `crossly api <tool>`, publish/ship/import helpers, `--json`, `--dry-run`, exit codes. |
| **crossly-mcp-server** | `@crossly/mcp` in any MCP client, least-privilege scopes, safe tool use. |

**Catalog and listings**

| Skill | What it does |
|---|---|
| **crossly-inventory** | Items, SKUs, variants, the quantity model across channels, channel caps and buffers, holds, units, cost basis. |
| **crossly-crosspost** | `POST /v1/listings` to many marketplaces, reading `jobs`/`skipped`/`warnings`, waiting for each platform, edit, reprice, delist. |
| **crossly-listing-overrides** | Per-platform overrides, field rules, policy presets, listing templates, SKU presets, eBay categories and item aspects. |
| **crossly-bulk-operations** | Bulk create, update, delist, relist and crosspost; bulk inventory edits; product sets; bulk batches and verifying results. |
| **crossly-imports-sync** | Import existing listings from marketplaces, CSV import/export, dedup and merge, continuous source-store sync. |
| **crossly-catalog-lookup** | Barcode and style-code lookup, Magic List, category taxonomies, reference lists, grading, search. |
| **crossly-ai-listing-tools** | Draft listings from photos, titles and descriptions, categorization and image tools on the seller's own AI key. |
| **crossly-marketplace-connections** | Connecting and monitoring marketplace accounts, health, account slots, disconnects, plus a per-platform reference (photos, title limit, required fields, weight, offers). |

**Selling and fulfilment**

| Skill | What it does |
|---|---|
| **crossly-pricing-offers** | Price rules and repricing, sold comps, offers to likers and watchers, answering offers, auto-accept/decline rules. |
| **crossly-inbox-messages** | The unified inbox, conversations and replies, canned responses, `inbox:*` vs `messages:*` scopes. |
| **crossly-orders-sales** | Orders and sales across marketplaces, `updatedSince` sync, line items, addresses, money fields, tracking, order webhooks. |
| **crossly-shipping-labels** | Rates, buying and voiding labels, marketplace labels vs Crossly Shipping, package weight and boxes, tracking, bulk ship. |
| **crossly-returns-refunds** | Refund options, full and partial refunds, cancellations, returns, disputes and their webhooks. |
| **crossly-analytics-profit** | KPIs, performance, inventory aging, net profit and COGS, bookkeeping, expenses, 1099-K, mileage, A/B experiments. |
| **crossly-payouts-billing** | Payout balances and schedules, plan limits and billing, Crossly Funding, with confirm-before-money-moves rules. |

**Automation, events and the store**

| Skill | What it does |
|---|---|
| **crossly-workflows** | The workflow engine: node catalog, validate, import, activate, run, runs, approvals, webhook triggers. |
| **crossly-automation-recipes** | The portable recipe JSON format, offline and online validation, paused import. |
| **crossly-webhooks** | Register endpoints, verify `Crossly-Signature` on the raw body, retries, dedupe, secret rotation, chat destinations. |
| **crossly-activity-log** | Search and export the Activity Log, outbound marketplace calls, email-detected events, detected-event rules. |
| **crossly-storefront-shop** | The seller's Crossly storefront site, branding, discount codes, product feeds. |
| **crossly-embed-storefront** | `@crossly/embed` custom elements and `crossly_pk_…` publishable keys for any website. |
| **crossly-customers-integrations** | Cross-marketplace customers, CRM exports, notification and CRM integrations. |
| **crossly-wholesale** | The B2B store: trade profile, catalogs and trade prices, buyers, groups, net terms, orders and invoices. |
| **crossly-ads** | Sponsored Listings campaigns, Boost, marketplace ad programs, reports and ad billing. |

**Teams and third-party apps**

| Skill | What it does |
|---|---|
| **crossly-team-stores** | Multiple stores per account, `X-Storefront-Id`, team members, invitations and per-store permissions. |
| **crossly-oauth-apps** | Build an app on Crossly: registration, allowed scopes, Atlas OAuth + PKCE, consent, token refresh, per-app webhooks, app-managed listings, review. |

**Buyer API**

| Skill | What it does |
|---|---|
| **crossly-buyer-api** | A shopper's app: buyer OAuth, `@crossly/buyer-sdk`, catalog search, cart, checkout and checkout controls, orders, feedback. |
| **crossly-buyer-shopping-agent** | An AI shopping agent: agent sessions, saved-search monitors, offers to sellers, wishlists, follows, cashback, gift cards, `@crossly/buyer-mcp`. |

## Other agents

[Hermes Agent](https://github.com/NousResearch/hermes-agent): the Agent Plugins v1 package in [`plugins/hermes`](plugins/hermes) (`hermes plugins install crossly` from the Hermes plugin catalog, or `hermes plugins install crossly-dev/crossly-skills#plugins/hermes`).

Cursor, GitHub Copilot, Windsurf, Cline, Gemini CLI, Zed and Aider rule files with the same ground rules live in [crossly-dev/crossly-ai-rules](https://github.com/crossly-dev/crossly-ai-rules); there is also a [Gemini CLI extension](https://github.com/crossly-dev/crossly-gemini) and a [Kiro power](https://github.com/crossly-dev/crossly-kiro). Each skill folder also works on its own: drop it into `.claude/skills/`, or upload the zip from a [release](https://github.com/crossly-dev/crossly-skills/releases) to claude.ai.

## AI models used

These skills are plain instructions; they call no model themselves. Some Crossly tools send part of a request to an AI model run by the AI provider set for the seller's account: Magic List (`magic_scan`, `magic_synthesize`, `listing_magic_fill`) and suggested replies (`inbox_ai_suggest`), plus the tools that read or draft listings (`import_listing_by_url`, `start_import`, `crosspost_listing`, `update_listing`). The provider is the seller's choice in Crossly settings, or the managing partner's for a partner-managed seller: OpenAI, Anthropic, Google, Groq, OpenRouter, xAI, Together AI or their own endpoint. With none set, no outside AI model is called. Each of these tools says what it sends.

## Develop

```bash
node scripts/build-all-in-one.mjs    # rebuild skills/crossly after editing any skill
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

- Crossly: https://crossly.net · Sign up: https://crossly.net/register
- Docs: https://crossly.net/docs
- OpenAPI: https://crossly.net/openapi/seller.json · https://crossly.net/openapi/buyer.json
- Playground (webhook signatures, token inspector, recipe validator): https://crossly-dev.github.io/crossly-playground/

## Links

- [MCP and AI agent guide](https://crossly.net/docs/mcp-agent)

## License

[MIT](LICENSE)

---

<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/crossly.svg" alt="Crossly"></a>
</p>
<p align="center">
  <b>Crossly</b>: list once, sell everywhere.<br>
  <a href="https://crossly.net">Website</a> · <a href="https://crossly.net/docs">API docs</a> · <a href="https://github.com/crossly-dev/crossly-sdk">SDK</a> · <a href="https://github.com/crossly-dev/crossly-cli">CLI</a> · <a href="https://github.com/crossly-dev/crossly-mcp">MCP</a> · <a href="https://github.com/crossly-dev">All repos</a>
</p>
