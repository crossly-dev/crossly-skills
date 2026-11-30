# Crossly installed

1. Enable it: `hermes plugins enable crossly`
2. Create a personal access token at https://crossly.net/settings/api (Settings → Dev → API & webhooks) with only the scopes the agent needs. No account yet? https://crossly.net/register
3. Store it as the plugin's secret: `hermes plugins config crossly` (or `hermes config set CROSSLY_PAT crossly_pat_live_...`, or the plugin's settings form in Desktop).
4. Start a new session and ask "Who am I on Crossly?"

Needs Node.js 20+ for `npx`. Hermes asks before every Crossly tool call: writes act on your real marketplace listings and orders.

Docs: https://crossly.net/docs/mcp-agent
