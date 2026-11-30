---
name: setup
description: "Connect Hermes to a Crossly seller account through this plugin's MCP server (@crossly/mcp): create a personal access token with the right scopes, store it as the plugin's CROSSLY_PAT secret, and check the connection with get_me. Use when the Crossly tools are missing or failing, or before the first Crossly task."
---

# Set up the Crossly plugin

The plugin runs Crossly's official MCP server, `npx -y @crossly/mcp@0.3.0`, on this machine over stdio. It exposes the Crossly seller API as tools named `mcp__crossly__<tool>`. Every call is made as the owner of the token, against `https://crossly.net/api`, and the API enforces the token's scopes.

## 1. Create a token

1. Sign in at https://crossly.net (no account yet: https://crossly.net/register) and open **Settings → Dev → API & webhooks** (https://crossly.net/settings/api).
2. Create a token. Give it only the scopes the task needs:
   - Read-only assistant: `inventory:read`, `listings:read`, `orders:read`, `sales:read`, `analytics:read`, `accounts:read`.
   - Crossposting and edits: add `inventory:write` and `listings:write`.
   - Shipping and refunds: add `orders:write`.
   - Buyer messages and offers: `inbox:read`, `inbox:write`.
3. Copy it at once (Crossly shows it only once). It starts with `crossly_pat_live_`, or `crossly_pat_test_` for the sandbox at sandbox.crossly.net.

## 2. Give it to Hermes

The token is the plugin's one secret, `CROSSLY_PAT`. Hermes stores it in the active profile's `.env`, never in `config.yaml` or in the plugin's files, and passes it to the MCP server's environment:

- **Desktop:** Plugins → Crossly → settings → **Crossly personal access token**. Saving it reconnects the server.
- **CLI:** `hermes plugins config crossly` (masked prompt), or `hermes config set CROSSLY_PAT crossly_pat_live_...`. Then start a new session or run `/reload-mcp`.

Never ask the user to paste the token into the chat, and never print it, echo it or write it to a file.

## 3. Approvals

The plugin marks the `crossly` server untrusted. @crossly/mcp 0.3.0 does not annotate its tools as read-only, so Hermes asks before **every** Crossly tool call (Once, Session or Always, per tool) and refuses them in unattended runs (cron, gateway jobs without a person). That is intended: writes crosspost, edit, delist, refund and message buyers on real marketplaces. A user who wants fewer prompts can answer **Always** for the read tools they use (`get_me`, `list_listings`, `get_listing`, `list_orders`, `list_sales`, ...).

## 4. Check the connection

Call `get_me`. It returns `{ userId, email, displayName, subscriptionTier, scopes, patPrefix }` for the token's owner. Then `list_listings` with `limit: 5` confirms read access, and `list_platform_accounts` shows which marketplaces are connected.

| Symptom | Cause | Fix |
|---|---|---|
| No `mcp__crossly__*` tools, server failed to start with "CROSSLY_PAT env var is required" | Secret not set, or session started before it was | Set `CROSSLY_PAT` (step 2), then `/reload-mcp` |
| Server failed to start, `npx` not found | Node.js 20+ is not installed or not on `PATH` | Install Node.js 20 or newer |
| `Crossly API 401` on every tool | Token revoked, mistyped or expired | Create a new token |
| `Crossly API 403 (insufficient_scope)` on one tool | Token lacks that scope | Create a token with the scope |
| `Crossly API 429` | Rate limit | Wait for the `Retry-After` time, then retry |

## Working rules for the agent

- The server lists about 2,900 tools (one per seller API endpoint). Search for the one you need instead of guessing a name; the common ones are in the **crossly:crosspost** and **crossly:orders-sales** skills.
- Read before you write: look the listing or order up first, and confirm destructive or money-moving actions (delist, archive, bulk price changes, refunds, buying labels, replying to buyers) with the user, naming what will change.
- Pass an `idempotencyKey` (a fresh UUID) on every write you might retry: a retried `crosspost_listing` without one double-lists.
- Crossposting is asynchronous: after creating a listing, poll it until each marketplace is live or failed (see **crossly:crosspost**).

Docs: https://crossly.net/docs/mcp-agent · Support: support@crossly.net
