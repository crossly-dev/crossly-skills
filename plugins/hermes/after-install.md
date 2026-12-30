# Crossly installed

1. Enable it: `hermes plugins enable crossly`
2. Create a personal access token at https://crossly.net/settings/api (Settings → API & developers → Personal access tokens) with only the scopes the agent needs. No account yet? https://crossly.net/register
3. Store it as the plugin's secret: `hermes plugins config crossly` (or `hermes config set CROSSLY_PAT crossly_pat_live_...`, or the plugin's settings form in Desktop).
4. Start a new session and ask "Which marketplaces are connected on my Crossly account?"

Needs Hermes 1.0.0 or later and Node.js 20+ for `npx`. Hermes asks before every Crossly tool call. Write tools act on your real listings and orders. The README has the full disclosure and how to serve more tools than the default 93.

Docs: https://crossly.net/docs/mcp-agent
