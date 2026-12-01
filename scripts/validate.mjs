#!/usr/bin/env node
// Validates the marketplace, the plugin manifest and every SKILL.md.
//
//   node scripts/validate.mjs            offline checks
//   node scripts/validate.mjs --online   also checks every /v1/... path against the live OpenAPI
//                                        specs and every MCP tool name against the published @crossly/mcp
//
// No dependencies. Exits non-zero on the first category with errors, after printing all of them.
import { readFileSync, readdirSync, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const online = process.argv.includes('--online');
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function readJson(rel) {
  try {
    return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
  } catch (e) {
    err(rel, `invalid JSON: ${e.message}`);
    return null;
  }
}

// ── marketplace.json ──────────────────────────────────────────────────
const market = readJson('.claude-plugin/marketplace.json');
if (market) {
  const at = '.claude-plugin/marketplace.json';
  if (typeof market.name !== 'string' || !NAME_RE.test(market.name) || market.name.includes('..')) err(at, 'name must be letters, digits, ".", "_", "-", starting alphanumeric');
  if (!market.owner || typeof market.owner.name !== 'string' || !market.owner.name) err(at, 'owner.name is required');
  if (!market.description) err(at, 'description is missing');
  if (!Array.isArray(market.plugins) || market.plugins.length === 0) err(at, 'plugins must be a non-empty array');
  const known = new Set(['name', 'description', 'owner', 'plugins', '$schema', 'version', 'metadata']);
  for (const k of Object.keys(market)) if (!known.has(k)) err(at, `unknown top-level field "${k}"`);
  const seen = new Set();
  for (const [i, p] of (market.plugins ?? []).entries()) {
    const pat = `${at} plugins[${i}]`;
    if (!p.name || !NAME_RE.test(p.name)) err(pat, 'name is required and must be a valid plugin id');
    if (seen.has(p.name)) err(pat, `duplicate plugin name ${p.name}`);
    seen.add(p.name);
    if (typeof p.source === 'string') {
      if (!(p.source === '.' || p.source.startsWith('./'))) err(pat, 'relative source must start with "./"');
      if (p.source.includes('..')) err(pat, 'source must not contain ".."');
      const dir = join(ROOT, p.source);
      if (!existsSync(dir) || !statSync(dir).isDirectory()) err(pat, `source ${p.source} does not exist`);
      const manifestPath = join(p.source, '.claude-plugin/plugin.json');
      if (existsSync(join(ROOT, manifestPath))) {
        const m = readJson(manifestPath);
        if (m && m.name !== p.name) err(pat, `entry name "${p.name}" differs from plugin.json name "${m.name}"`);
      }
    } else if (!p.source || typeof p.source !== 'object') {
      err(pat, 'source is required');
    }
  }
}

// ── plugin.json ───────────────────────────────────────────────────────
const plugin = readJson('.claude-plugin/plugin.json');
if (plugin) {
  const at = '.claude-plugin/plugin.json';
  if (!plugin.name || !KEBAB.test(plugin.name)) err(at, 'name must be kebab-case');
  if (/^(claude|anthropic|anthropics|cc-plugin)-/.test(plugin.name ?? '')) err(at, 'name is reserved');
  for (const k of ['version', 'description']) if (!plugin[k]) err(at, `${k} is missing`);
  if (!plugin.author?.name) err(at, 'author.name is missing');
  if (plugin.homepage) { try { new URL(plugin.homepage); } catch { err(at, 'homepage must be a URL'); } }
  for (const [key, opt] of Object.entries(plugin.userConfig ?? {})) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) err(at, `userConfig key ${key} is not an identifier`);
    for (const f of ['type', 'title', 'description']) if (!opt[f]) err(at, `userConfig.${key}.${f} is required`);
    const allowed = new Set(['type', 'title', 'description', 'required', 'default', 'options', 'multiple', 'sensitive', 'min', 'max']);
    for (const f of Object.keys(opt)) if (!allowed.has(f)) err(at, `userConfig.${key}.${f} is not a known field`);
  }
  const refs = JSON.stringify(plugin.mcpServers ?? {}).match(/\$\{user_config\.([A-Za-z0-9_]+)\}/g) ?? [];
  for (const r of refs) {
    const key = r.slice('${user_config.'.length, -1);
    if (!plugin.userConfig?.[key]) err(at, `${r} references an undeclared userConfig option`);
  }
}

// ── skills ────────────────────────────────────────────────────────────
const skillsDir = join(ROOT, 'skills');
const skills = readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory());
if (skills.length === 0) err('skills/', 'no skills found');
const skillText = {};
for (const dir of skills) {
  const rel = `skills/${dir}/SKILL.md`;
  if (!existsSync(join(ROOT, rel))) { err(rel, 'missing'); continue; }
  const text = readFileSync(join(ROOT, rel), 'utf8');
  skillText[dir] = text;
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { err(rel, 'no YAML frontmatter at the top'); continue; }
  const fields = {};
  for (const line of fm[1].split('\n')) {
    const m = line.match(/^([a-z-]+):\s?(.*)$/);
    if (m) fields[m[1]] = m[2].trim();
    else if (line.trim()) err(rel, `unparseable frontmatter line: ${line}`);
  }
  if (fields.name !== dir) err(rel, `name "${fields.name}" must equal the folder name "${dir}"`);
  if (!fields.name || !KEBAB.test(fields.name) || fields.name.length > 64) err(rel, 'name must be lowercase letters, digits and hyphens, at most 64 characters');
  if (/anthropic|claude/.test(fields.name ?? '')) err(rel, 'name must not contain "anthropic" or "claude"');
  if (!fields.description) err(rel, 'description is required');
  else {
    if (fields.description.length > 1024) err(rel, `description is ${fields.description.length} characters (max 1024)`);
    if (/<[a-z][^>]*>/i.test(fields.description)) err(rel, 'description must not contain XML tags');
    // An unquoted YAML scalar breaks on ": " (a nested mapping) or " #" (a comment); strict parsers such as the
    // skills CLI then skip the whole skill.
    if (!/^["']/.test(fields.description) && /: | #/.test(fields.description)) err(rel, 'description contains ": " or " #", which breaks YAML parsing; reword it');
  }
  const body = text.slice(fm[0].length);
  if (body.split('\n').length > 500) err(rel, 'SKILL.md body should stay under 500 lines');
  if (/crossly_pat_(live|test)_[0-9a-f]{8}_[a-z0-9]{32}/.test(text)) err(rel, 'contains something shaped like a real PAT');
  const fences = (body.match(/^```/gm) ?? []).length;
  if (fences % 2) err(rel, 'unbalanced code fences');
}

// ── online: endpoints and MCP tools are real ──────────────────────────
if (online) {
  const specs = await Promise.all(
    ['seller', 'buyer'].map(async (s) => {
      if (process.env.SPEC_DIR) return JSON.parse(readFileSync(join(process.env.SPEC_DIR, `${s}.json`), "utf8"));
      const res = await fetch(`https://crossly.net/openapi/${s}.json`);
      if (!res.ok) throw new Error(`could not fetch the ${s} spec: HTTP ${res.status}`);
      return res.json();
    }),
  );
  const ops = new Map(); // normalised path -> Set of methods
  for (const spec of specs) {
    for (const [p, item] of Object.entries(spec.paths)) {
      const key = p.replace(/\{[^}]+\}/g, '{}');
      const set = ops.get(key) ?? new Set();
      for (const m of Object.keys(item)) set.add(m.toUpperCase());
      ops.set(key, set);
    }
  }
  const norm = (p) => p.replace(/\{[^}]*\}|<[^>]*>/g, '{}').replace(/[?#].*$/, '').replace(/[.,:;)`'"]+$/, '');
  for (const [dir, text] of Object.entries(skillText)) {
    const rel = `skills/${dir}/SKILL.md`;
    for (const m of text.matchAll(/(?:\b(GET|POST|PUT|PATCH|DELETE)\s+)?(?<![\w.])\/v1\/[A-Za-z0-9_\-/{}<>.*]+/g)) {
      const method = m[1];
      const raw = m[0].replace(/^(GET|POST|PUT|PATCH|DELETE)\s+/, '');
      let path = norm(raw);
      if (path.endsWith('/*')) {
        const prefix = path.slice(0, -1);
        if (![...ops.keys()].some((k) => k.startsWith(prefix))) err(rel, `no endpoint under ${raw}`);
        continue;
      }
      const methods = ops.get(path);
      if (!methods) err(rel, `${raw} is not in the seller or buyer OpenAPI spec`);
      else if (method && !methods.has(method)) err(rel, `${method} ${raw}: the spec has only ${[...methods].join(', ')}`);
    }
  }

  // MCP tool names quoted in the MCP skills must exist in the published package.
  if (!process.argv.includes("--no-mcp")) {
  const tmp = mkdtempSync(join(tmpdir(), 'crossly-mcp-'));
  try {
    execFileSync('npm', ['pack', '@crossly/mcp', '--silent'], { cwd: tmp, stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32' });
    const tgz = readdirSync(tmp).find((f) => f.endsWith('.tgz'));
    execFileSync('tar', ['xzf', tgz], { cwd: tmp });
    const names = new Set();
    const walk = (d) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (f.endsWith('.js')) for (const m of readFileSync(p, 'utf8').matchAll(/name: '([a-z0-9_]+)'/g)) names.add(m[1]);
      }
    };
    walk(join(tmp, 'package', 'dist'));
    // Skills written against the MCP tools: every backticked snake_case word in them must be a real tool.
    const MCP_SKILLS = ['crossly-mcp-server', 'crossly-setup', 'crossly-crosspost-listing', 'crossly-daily-sales-report', 'crossly-handle-offers', 'crossly-stock-fix'];
    const notTools = new Set(['user_config', 'needs_fulfillment', 'insufficient_scope']); // backticked words that are not tool names
    for (const dir of MCP_SKILLS) {
      const quoted = new Set([...(skillText[dir] ?? '').matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)].map((m) => m[1]));
      for (const q of quoted) if (!notTools.has(q) && !names.has(q)) err(`skills/${dir}/SKILL.md`, `\`${q}\` is not a tool in the published @crossly/mcp`);
    }
    console.log(`checked against ${names.size} @crossly/mcp tools`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  }
}

if (errors.length) {
  for (const e of errors) console.error(`ERROR ${e}`);
  console.error(`\n${errors.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: marketplace, plugin manifest and ${skills.length} skills are valid${online ? ' (checked online)' : ''}.`);
