# Crossly for Hermes Agent

Run a reselling business from [Hermes Agent](https://github.com/NousResearch/hermes-agent). This plugin connects Hermes to [Crossly](https://crossly.net), the crosslisting platform for resellers, through Crossly's official MCP server [`@crossly/mcp`](https://www.npmjs.com/package/@crossly/mcp): list once, sell on eBay, Poshmark, Mercari, Depop, Etsy, Grailed, Vinted, Whatnot, Shopify and more.

Ask Hermes things like:

- "List these 5 items on eBay, Poshmark and Mercari."
- "Which of my listings have been up for 60+ days without a sale? Drop them 10%."
- "What sold this week, and what was my profit after fees?"
- "Add tracking 1Z999AA10123456784 to my latest Poshmark order."

## What's inside

An [Agent Plugins v1](https://agent-plugins.org/specification) package, configuration only (no code of its own):

| File | Purpose |
|---|---|
| `plugin.json` | Manifest. Marks the `crossly` MCP server untrusted and declares the `CROSSLY_PAT` secret. |
| `mcp.json` | Runs `npx -y @crossly/mcp@0.3.0` over stdio, passing `CROSSLY_PAT` through. |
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
2. Create a personal access token at crossly.net → **Settings → API & developers** (https://crossly.net/settings/api) with only the scopes you want the agent to have (see [`skills/setup`](skills/setup/SKILL.md)).
3. Give it to Hermes as the plugin's secret: in Desktop, the Crossly plugin's settings form (**Crossly personal access token**); on the CLI, `hermes plugins config crossly` (masked prompt) or `hermes config set CROSSLY_PAT crossly_pat_live_...`. Hermes keeps it in the profile's `.env` and hands it to the MCP server; it is never written to the plugin's files or `config.yaml`.
4. Start a new session and ask: "Who am I on Crossly?" Hermes should call `get_me` and answer with your account.

## What it does on your machine (disclosure)

- **Downloads and runs an npm package.** The first session runs `npx -y @crossly/mcp@0.3.0`, which downloads `@crossly/mcp` 0.3.0 (pinned) and its npm dependencies (`@crossly/sdk`, `@modelcontextprotocol/sdk`, `zod`, caret ranges resolved by npm at download time, not covered by the catalog pin) into the npm cache, then runs it as a local stdio process for the length of the session. It never updates itself; a new version reaches you only through a new plugin release. The first start takes longer (the download, then about 45 s to list the server's tools).
- **Network calls go to Crossly only.** The server talks to the Crossly API at `https://crossly.net/api` with your token (a `crossly_pat_test_` token targets the sandbox). Crossly then acts on the marketplaces you connected in the Crossly web app. The server opens no listening port. It touches local files only in a few Crossly Worlds developer tools, each on a folder path given in the call: `upload_worlds_place_folder`, `validate_world_game_package` and `submit_world_game_package` read that folder and upload its files to Crossly, and `scaffold_world_game` writes a starter project into it.
- **Write tools act on real marketplace accounts.** A tool for every seller API endpoint (over 3,000) covers the whole seller API: creating and crossposting listings, editing prices, delisting across marketplaces, submitting tracking, buying shipping labels (charges your Crossly shipping wallet), refunds, replying to buyers and answering offers, automation rules and webhooks. What a call may do is limited by the scopes on your token.
- **Hermes asks before every Crossly call.** The package marks the server untrusted. `@crossly/mcp` 0.3.0 does not annotate any tool as read-only, so Hermes asks for approval before each tool call, reads included (Once / Session / Always per tool), and refuses them in unattended runs (cron, gateway).
- **Data reaches your model provider.** Tool results (listings, orders, buyer names and addresses, sales figures) go into the conversation and so to whichever model Hermes uses.
- **Credentials.** The only secret is `CROSSLY_PAT`, stored by Hermes. Revoke it any time in Crossly's settings. Every call is recorded in your Crossly account's API activity log (Settings → API & developers → Activity). No telemetry.

## Links

- Crossly: https://crossly.net · Sign up: https://crossly.net/register
- MCP agent docs: https://crossly.net/docs/mcp-agent
- Privacy: https://crossly.net/legal/privacy · Terms: https://crossly.net/legal/terms
- Support: support@crossly.net · Issues: https://github.com/crossly-dev/crossly-skills/issues

## License

[MIT](../../LICENSE)
