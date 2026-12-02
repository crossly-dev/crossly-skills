#!/usr/bin/env node
// Builds skills/crossly, the all-in-one skill: one SKILL.md that routes to every other skill, with each skill's
// body bundled as references/<name>.md. Install one skill, get them all. The single skills stay the source of truth;
// rerun this after editing any of them:   node scripts/build-all-in-one.mjs
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = join(ROOT, 'skills');
const AIO = 'crossly';
const out = join(SKILLS, AIO);

const GROUPS = [
  ['Get started', ['crossly-setup', 'crossly-mcp-server', 'crossly-cli', 'crossly-api-setup', 'crossly-api-conventions', 'crossly-sandbox-testing', 'crossly-marketplace-connections', 'crossly-team-stores']],
  ['Listings and crossposting', ['crossly-crosspost-listing', 'crossly-crosspost', 'crossly-listing-overrides', 'crossly-bulk-operations', 'crossly-ai-listing-tools', 'crossly-catalog-lookup']],
  ['Inventory and imports', ['crossly-inventory', 'crossly-stock-fix', 'crossly-imports-sync']],
  ['Selling: orders, offers, messages', ['crossly-orders-sales', 'crossly-handle-offers', 'crossly-pricing-offers', 'crossly-inbox-messages', 'crossly-shipping-labels', 'crossly-returns-refunds', 'crossly-customers-integrations']],
  ['Money and reports', ['crossly-daily-sales-report', 'crossly-analytics-profit', 'crossly-payouts-billing', 'crossly-ads']],
  ['Automation', ['crossly-workflows', 'crossly-automation-recipes', 'crossly-webhooks', 'crossly-activity-log']],
  ['Storefront, wholesale and buyers', ['crossly-storefront-shop', 'crossly-embed-storefront', 'crossly-wholesale', 'crossly-buyer-api', 'crossly-buyer-shopping-agent', 'crossly-oauth-apps']],
];

const dirs = readdirSync(SKILLS).filter((d) => d !== AIO && statSync(join(SKILLS, d)).isDirectory());
const grouped = new Set(GROUPS.flatMap(([, s]) => s));
const missing = dirs.filter((d) => !grouped.has(d));
if (missing.length) GROUPS.push(['More', missing]);

const parse = (d) => {
  const text = readFileSync(join(SKILLS, d, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  const desc = (fm[1].match(/^description:\s*(.*)$/m)?.[1] ?? '').replace(/^["']|["']$/g, '');
  return { desc, body: text.slice(fm[0].length).trim() };
};
const firstSentence = (s) => (s.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s).trim();

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'references'), { recursive: true });

const lines = [];
for (const [title, names] of GROUPS) {
  const present = names.filter((n) => dirs.includes(n));
  if (!present.length) continue;
  lines.push(`## ${title}`, '');
  for (const n of present) {
    const { desc, body } = parse(n);
    writeFileSync(join(out, 'references', `${n}.md`), `<!-- Generated from skills/${n}/SKILL.md by scripts/build-all-in-one.mjs. Edit that file, not this one. -->\n\n${body}\n`);
    lines.push(`- [${n.replace(/^crossly-/, '')}](references/${n}.md): ${firstSentence(desc)}`);
  }
  lines.push('');
}

const description =
  'Everything Crossly in one skill. Crossly (crossly.net) lists one inventory on many marketplaces (eBay, Poshmark, Mercari, Depop, Etsy, Grailed and more). Use for any Crossly task, setting up the MCP server, CLI or API, crossposting and editing listings, inventory and stock fixes, imports, orders, offers, buyer messages, shipping labels, returns, sales and profit reports, payouts, ads, workflows and webhooks, storefronts, wholesale and the buyer API. Routes to the right guide and loads only that one.';

writeFileSync(
  join(out, 'SKILL.md'),
  `---
name: ${AIO}
description: ${description}
---

# Crossly (all skills)

Crossly (https://crossly.net) lists one inventory on many marketplaces and runs the store behind it: orders, offers,
messages, shipping, money and automation. This skill holds every Crossly guide. Pick the one that matches the task
from the index below, read that file, and follow it. Read only what the task needs; each guide stands alone.

If the Crossly tools are not available yet (no \`crossly\` MCP server, or calls return 401), start with
[setup](references/crossly-setup.md).

${lines.join('\n').trim()}
`,
);
console.log(`built skills/${AIO} from ${dirs.length} skills`);
