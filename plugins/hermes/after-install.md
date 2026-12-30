# Crossly installed

1. Enable it: `hermes plugins enable crossly`
2. Create a personal access token at https://crossly.net/settings/api (Settings → API & developers → Personal access tokens) with only the scopes the agent needs. No account yet? https://crossly.net/register
3. Store it as the plugin's secret: `hermes plugins config crossly` (or `hermes config set CROSSLY_PAT crossly_pat_live_...`, or the plugin's settings form in Desktop).
4. Start a new session and ask "Who am I on Crossly?"

Needs Node.js 20+ for `npx`. Write tools act on your real listings and orders. Hermes 1.0.0 and later ask before every Crossly tool call; Hermes 0.23.5 and 0.23.6 ask only before the tools the server does not mark read-only. The README has the full disclosure.

Docs: https://crossly.net/docs/mcp-agent
