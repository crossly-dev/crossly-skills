# Crossly for Hermes Agent

Run a reselling business from [Hermes Agent](https://github.com/NousResearch/hermes-agent). This plugin connects Hermes to [Crossly](https://crossly.net), the crosslisting platform for resellers, through Crossly's MCP server [`@crossly/mcp`](https://www.npmjs.com/package/@crossly/mcp): list an item once and sell it on every marketplace your Crossly account sells on.

Ask Hermes things like:

- "List these 5 items on all my marketplaces."
- "Which of my listings have been up for 60+ days without a sale? Drop them 10%."
- "What sold this week, and what was my profit after fees?"
- "Add tracking 1Z999AA10123456784 to my latest order."

## What's inside

An [Agent Plugins v1](https://agent-plugins.org/specification) package, configuration only (no code of its own):

| File | Purpose |
|---|---|
| `plugin.json` | Manifest. Marks the `crossly` MCP server untrusted and declares the `CROSSLY_PAT` secret. |
| `mcp.json` | Runs `npx -y @crossly/mcp@0.3.21 --toolsets=directory` over stdio, passing `CROSSLY_PAT` through. |
| `skills/setup` | Token, scopes, storing the secret, approvals, troubleshooting (`crossly:setup`) |
| `skills/crosspost` | Create, crosspost, poll, edit and delist listings (`crossly:crosspost`) |
| `skills/orders-sales` | Orders, shipping and tracking, sales and profit (`crossly:orders-sales`) |

## Install

Requirements: Hermes 1.0.0 or later, Node.js 20+ (for `npx`) and a Crossly account ([sign up](https://crossly.net/register)).

1. Install and enable the plugin from the Hermes plugin catalog:
   ```bash
   hermes plugins install crossly
   hermes plugins enable crossly
   ```
   (Straight from this repository instead: `hermes plugins install crossly-dev/crossly-skills#plugins/hermes`.)
2. Create a personal access token at crossly.net → **Settings → API & developers → Personal access tokens** (https://crossly.net/settings/api) with only the scopes you want the agent to have (see [`skills/setup`](skills/setup/SKILL.md)).
3. Give it to Hermes as the plugin's secret: in Desktop, the Crossly plugin's settings form (**Crossly personal access token**); on the CLI, `hermes plugins config crossly` (masked prompt) or `hermes config set CROSSLY_PAT crossly_pat_live_...`. Hermes keeps it in the profile's `.env` and hands it to the MCP server; it is never written to the plugin's files or `config.yaml`.
4. Start a new session and ask: "Which marketplaces are connected on my Crossly account?" Hermes should call `list_platform_accounts` and answer with your accounts.

## Tools: the default 93, and how to get more

The plugin starts the server with `--toolsets=directory`, Crossly's standard set: 93 tools for listings and crossposting, inventory, orders, offers, buyer messages, sales and analytics. The package has 3,364 tools in all, grouped into toolsets, and the one argument decides which are served:

| Argument | Tools | Adds |
|---|---|---|
| `--toolsets=directory` (the plugin's default) | 93 | |
| `--toolsets=directory,orders` | 254 | shipping labels (`order_rates`, `order_label`), refunds (`refund_order`), the rest of the order tools |
| `--toolsets=directory,listings` | 257 | bulk listing tools (`bulk_create_listings`, `bulk_delist_listings`, `bulk_relist_listings`), templates, repricing |
| `--toolsets=directory,account` | 234 | account, API tokens, team (`get_me`) |
| `--toolsets=core` | 753 | all of listings, inventory, orders, marketplaces, messaging and analytics |

Names combine with commas, and an unknown name stops the server with an error that lists the valid ones (`listings`, `inventory`, `orders`, `marketplaces`, `messaging`, `analytics`, `automation`, `account`, `storefront`, `ads`, `money`, `wholesale`, `buyer`, `world`, `tcg`, `vault-markets`, `web3`, plus `core`, `directory` and `all`). The wider toolsets include tools that move money (labels, refunds, payouts, ad spend, trading), manage API tokens and webhooks, and, in `world`, four tools that read or write a local folder; the disclosure below covers the default set only.

To change it, change that argument. It lives in this plugin's `mcp.json`, which Hermes installs at the catalog's pinned commit. Hermes's plugin guide says a server named `crossly` under `mcp_servers` in your own `config.yaml` replaces the package's command and keeps the server untrusted, so that entry (the same `npx` command, your `--toolsets=` value, and `CROSSLY_PAT` in its `env`) is the place for it. We have not tested that route ourselves. Setting `CROSSLY_TOOLSETS` in your shell does nothing here: Hermes does not pass it to the server.

## What it does on your machine (disclosure)

The figures below were taken from `@crossly/mcp` 0.3.21 itself: the tool counts and annotations by starting it with the plugin's exact command and reading its `tools/list`, the rest by reading the package.

- **Downloads and runs an npm package.** The first session runs `npx -y @crossly/mcp@0.3.21 --toolsets=directory`, which downloads `@crossly/mcp` 0.3.21 (pinned) and its npm dependencies into the npm cache, then runs it as a local stdio process for the length of the session. Three of its four direct dependencies are caret ranges (`@crossly/sdk` ^0.3.14, `@modelcontextprotocol/sdk` ^1.32.1, `zod` ^4.6.7; `@modelcontextprotocol/server` is exact, 2.6.0), so npm picks their versions, and those of their own dependencies (about 100 packages in all), at download time: neither this plugin's pin nor the catalog's covers them. The package never updates itself; a new version reaches you only through a new plugin release.
- **Network calls go to Crossly only.** The server talks to the Crossly API at `https://crossly.net/api` with your token (a `crossly_pat_test_` token acts only on a sandbox seller, at the same address). It opens no listening port. No tool in the default set reads or writes local files. `@crossly/mcp` and `@crossly/sdk` contain no telemetry.
- **Write tools act on your real seller accounts.** Within the scopes of your token, the 39 tools of the default set that are not marked read-only create, crosspost, edit, schedule, relist and delist listings on your marketplaces, drop prices, share listings and send offers to likers, import your existing listings, create, edit and archive inventory items and adjust stock, submit tracking, cancel orders and answer cancel requests (cancelling an order on Crossly's own marketplace refunds the buyer), open returns and decline return requests, message and reply to buyers, and answer or send offers. The default set has no tool that buys a shipping label, issues a refund on its own, pays out, spends on ads, trades, or manages API tokens or webhooks. The token's scopes are the real limit: give it only the ones the task needs.
- **Annotations.** Every tool carries MCP annotations. Of the 93, 54 are marked read-only (`readOnlyHint: true`) and 39 are not; of those 39, 35 are marked destructive and 4 are not (`create_inventory_item`, `duplicate_listing`, `check_listing_duplicates`, `inbox_ai_suggest`). The package derives the read-only mark from the tool's Crossly API call (a GET is read-only), with a list of manual exceptions.
- **Hermes asks before every Crossly call.** The package marks the server untrusted. Hermes 1.0.0 and later then ask before every tool call on it, reads included (Once / Session / Always per tool), and ignore the server's read-only marks; a call is refused when nobody can answer (cron, gateway). Hermes's YOLO mode and `approvals.mode: off` skip the question. Older Hermes releases trusted the read-only marks, which is why this plugin asks for 1.0.0.
- **Eight tools use an outside AI model.** `magic_scan`, `magic_synthesize`, `listing_magic_fill`, `inbox_ai_suggest`, `import_listing_by_url`, `start_import`, `crosspost_listing` and `update_listing` carry an "AI:" note in their description saying when: Crossly sends item photos, listing details or a conversation's messages to the AI provider set for your Crossly account (by you under Settings → Integrations, or by a partner that manages your account), and with none set no outside AI model is called. `magic_scan` also sends the item's main photo to an image search service Crossly uses.
- **Data reaches your model provider.** Tool results (listings, orders, buyer names, phone numbers and addresses, sales figures) go into the conversation and so to whichever model Hermes uses.
- **Credentials.** The only secret is `CROSSLY_PAT`, stored by Hermes. Revoke it any time in Crossly's settings. Calls are recorded in your Crossly account's API activity log (Settings → API & developers → Activity).

## Links

- Crossly: https://crossly.net · Sign up: https://crossly.net/register
- MCP agent docs: https://crossly.net/docs/mcp-agent
- Privacy: https://crossly.net/legal/privacy · Terms: https://crossly.net/legal/terms
- Support: support@crossly.net · Issues: https://github.com/crossly-dev/crossly-skills/issues

## License

[MIT](../../LICENSE)
