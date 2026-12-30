---
name: setup
description: "Connect Hermes to a Crossly seller account through this plugin's MCP server (@crossly/mcp): create a personal access token with the right scopes, store it as the plugin's CROSSLY_PAT secret, and check the connection with list_platform_accounts. Use when the Crossly tools are missing or failing, or before the first Crossly task."
---

# Set up the Crossly plugin

The plugin runs Crossly's MCP server, `npx -y @crossly/mcp@0.3.21 --toolsets=directory`, on this machine over stdio. It exposes Crossly's standard set of 93 seller tools, named `mcp__crossly__<tool>`. Every call is made as the owner of the token, against `https://crossly.net/api`, and the API enforces the token's scopes.

## 1. Create a token

1. Sign in at https://crossly.net (no account yet: https://crossly.net/register) and open **Settings → API & developers → Personal access tokens** (https://crossly.net/settings/api).
2. Create a token. Give it only the scopes the task needs:
   - Read-only assistant: `inventory:read`, `listings:read`, `orders:read`, `sales:read`, `analytics:read`, `accounts:read`.
   - Crossposting and edits: add `inventory:write` and `listings:write`.
   - Tracking and cancelling orders: add `orders:write`; a cancel that refunds the buyer also needs `orders:refund`.
   - Buyer messages and offers: `inbox:read`, `inbox:write`.
3. Copy it at once (Crossly shows it only once). It starts with `crossly_pat_live_`, or `crossly_pat_test_` for a token created on a sandbox seller (it acts only on that seller).

## 2. Give it to Hermes

The token is the plugin's one secret, `CROSSLY_PAT`. Hermes stores it in the active profile's `.env`, never in `config.yaml` or in the plugin's files, and passes it to the MCP server's environment:

- **Desktop:** Plugins → Crossly → settings → **Crossly personal access token**. Saving it reconnects the server.
- **CLI:** `hermes plugins config crossly` (masked prompt), or `hermes config set CROSSLY_PAT crossly_pat_live_...`. Then start a new session or run `/reload-mcp`.

Never ask the user to paste the token into the chat, and never print it, echo it or write it to a file.

## 3. Approvals

The plugin marks the `crossly` server untrusted and needs Hermes 1.0.0 or later. Hermes then asks before **every** Crossly tool call, reads included (Once, Session or Always, per tool), whatever the server says about a tool, and refuses the call in unattended runs (cron, gateway jobs without a person). That is intended: writes crosspost, edit, delist, cancel orders and message buyers on the seller's real accounts. A user who wants fewer prompts can answer **Always** for the read tools they use (`list_listings`, `get_listing`, `list_orders`, `list_sales`, ...).

## 4. Check the connection

Call `list_platform_accounts`: an answer proves the token works and shows which marketplaces are connected. Then `list_listings` with `limit: 5` confirms read access to listings.

| Symptom | Cause | Fix |
|---|---|---|
| No `mcp__crossly__*` tools, server failed to start with "CROSSLY_PAT env var is required" | Secret not set, or session started before it was | Set `CROSSLY_PAT` (step 2), then `/reload-mcp` |
| Server failed to start, `npx` not found | Node.js 20+ is not installed or not on `PATH` | Install Node.js 20 or newer |
| `HTTP 401` on every tool | Token revoked, mistyped or expired | Create a new token |
| `HTTP 403`, code `insufficient_scope`, on one tool | Token lacks that scope | Create a token with the scope |
| `HTTP 429` | Rate limit | Wait, then retry |

## Working rules for the agent

- The plugin serves 93 tools (the `directory` toolset of @crossly/mcp 0.3.21); the common ones are in the **crossly:crosspost** and **crossly:orders-sales** skills. The package has more, in other toolsets: shipping labels and refunds in `orders`, bulk listing tools in `listings`, account and token tools in `account`. If a task needs a tool that is not listed, do not guess a name: tell the user which toolset has it. Only the user can add one, by changing the server's `--toolsets=` argument (the plugin README shows how).
- Read before you write: look the listing or order up first, and confirm destructive or money-moving actions (delist, archive, price drops, cancellations, replying to buyers) with the user, naming what will change.
- Pass an `idempotencyKey` (a fresh UUID) on every write you might retry: a retried `crosspost_listing` without one double-lists.
- Crossposting is asynchronous: after creating a listing, poll it until each marketplace is live or failed (see **crossly:crosspost**).

Docs: https://crossly.net/docs/mcp-agent · Support: support@crossly.net
