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
| `mcp.json` | Runs `npx -y @crossly/mcp@0.3.21` over stdio, passing `CROSSLY_PAT` through. |
| `skills/setup` | Token, scopes, storing the secret, approvals, troubleshooting (`crossly:setup`) |
| `skills/crosspost` | Create, crosspost, poll, edit and delist listings (`crossly:crosspost`) |
| `skills/orders-sales` | Orders, shipping and tracking, sales and profit (`crossly:orders-sales`) |

## Install

Requirements: Node.js 20+ (for `npx`) and a Crossly account ([sign up](https://crossly.net/register)).

1. Install and enable the plugin from the Hermes plugin catalog:
   ```bash
   hermes plugins install crossly
   hermes plugins enable crossly
   ```
   (Straight from this repository instead: `hermes plugins install crossly-dev/crossly-skills#plugins/hermes`.)
2. Create a personal access token at crossly.net → **Settings → API & developers → Personal access tokens** (https://crossly.net/settings/api) with only the scopes you want the agent to have (see [`skills/setup`](skills/setup/SKILL.md)).
3. Give it to Hermes as the plugin's secret: in Desktop, the Crossly plugin's settings form (**Crossly personal access token**); on the CLI, `hermes plugins config crossly` (masked prompt) or `hermes config set CROSSLY_PAT crossly_pat_live_...`. Hermes keeps it in the profile's `.env` and hands it to the MCP server; it is never written to the plugin's files or `config.yaml`.
4. Start a new session and ask: "Who am I on Crossly?" Hermes should call `get_me` and answer with your account.

## What it does on your machine (disclosure)

The figures below were taken from `@crossly/mcp` 0.3.21 itself: the tool counts and annotations by starting it and reading its `tools/list`, the rest by reading the package.

- **Downloads and runs an npm package.** The first session runs `npx -y @crossly/mcp@0.3.21`, which downloads `@crossly/mcp` 0.3.21 (pinned) and its npm dependencies into the npm cache, then runs it as a local stdio process for the length of the session. Three of its four direct dependencies are caret ranges (`@crossly/sdk` ^0.3.14, `@modelcontextprotocol/sdk` ^1.32.1, `zod` ^4.6.7; `@modelcontextprotocol/server` is exact, 2.6.0), so npm picks their versions, and those of their own dependencies (about 100 packages in all), at download time: neither this plugin's pin nor the catalog's covers them. The package never updates itself; a new version reaches you only through a new plugin release.
- **Network calls go to Crossly only.** The server talks to the Crossly API at `https://crossly.net/api` with your token (a `crossly_pat_test_` token acts only on a sandbox seller, at the same address). It opens no listening port. `@crossly/mcp` and `@crossly/sdk` contain no telemetry.
- **It serves every Crossly tool: 3,364 of them.** Run this way the server lists all of its toolsets, far more than listings and orders: storefront, ads, payouts and funding, wholesale, buying, team and API tokens, webhooks and automation, and Crossly's World, TCG, Vault Markets (trading) and Web3 products. The package serves fewer only when `CROSSLY_TOOLSETS` (or `--toolsets=`) names toolsets, for example `core` (753 tools); this plugin sets neither. The tool list is about 3.3 MB, so the first start of a session is slow.
- **Write tools act on your real seller accounts.** Within the scopes of your token they create, crosspost, edit and delist listings on your marketplaces, submit tracking, buy shipping labels (charged to you), refund and cancel orders, reply to buyers and answer offers, and, with the wider toolsets above, change payouts, spend on ads, place trades, create API tokens and register webhooks. The token's scopes are the real limit: give it only the ones the task needs.
- **Read-only annotations.** Every tool carries MCP annotations: 1,568 are marked read-only (`readOnlyHint: true`) and 1,796 are not; of those, 1,568 are marked destructive and 228 additive. The package derives the read-only mark from the tool's Crossly API call (a GET is read-only), with a list of manual exceptions. One mark is wrong in 0.3.21: `scaffold_world_game` is marked read-only but writes files to your disk (see the next point).
- **When Hermes asks.** The package marks the server untrusted. Hermes 1.0.0 and later then ask before **every** Crossly tool call, reads included (Once / Session / Always per tool): they ignore the server's read-only marks. Hermes 0.23.5 and 0.23.6 trust those marks: there the 1,568 tools marked read-only run without asking and only the other 1,796 ask. Both refuse a call that needs approval when nobody can answer (cron, gateway). Hermes's YOLO mode and `approvals.mode: off` skip the question.
- **Four tools touch local files.** They are Crossly Worlds developer tools and each acts on a folder path given in the call. `upload_worlds_place_folder`, `validate_world_game_package` and `submit_world_game_package` read that folder and upload its files to Crossly. `scaffold_world_game` writes a starter project into a new folder; because it is wrongly marked read-only, Hermes 0.23.5 and 0.23.6 run it without asking.
- **Some tools use an outside AI model.** Eight tools carry an "AI:" note in their description, `magic_scan`, `magic_synthesize`, `listing_magic_fill` and `inbox_ai_suggest` among them: for those, Crossly sends item photos, listing details or a conversation's messages to the AI provider set for your Crossly account (by you under Settings → Integrations, or by a partner that manages your account), and with none set no outside AI model is called. `magic_scan` also sends the item's main photo to an image search service Crossly uses. Other tools in the full list are AI features too (25 have `ai` in their name, such as `bulk_ai_respond` and `ai_enhance_listing`); this README does not go through them one by one.
- **Data reaches your model provider.** Tool results (listings, orders, buyer names, phone numbers and addresses, sales figures) go into the conversation and so to whichever model Hermes uses.
- **Credentials.** The only secret is `CROSSLY_PAT`, stored by Hermes. Revoke it any time in Crossly's settings. Calls are recorded in your Crossly account's API activity log (Settings → API & developers → Activity).

## Links

- Crossly: https://crossly.net · Sign up: https://crossly.net/register
- MCP agent docs: https://crossly.net/docs/mcp-agent
- Privacy: https://crossly.net/legal/privacy · Terms: https://crossly.net/legal/terms
- Support: support@crossly.net · Issues: https://github.com/crossly-dev/crossly-skills/issues

## License

[MIT](../../LICENSE)
