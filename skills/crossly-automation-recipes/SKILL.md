---
name: crossly-automation-recipes
description: Write, validate and import a Crossly automation recipe, the portable JSON format for one automation rule (schemaVersion 1, trigger, optional condition, action) described by https://crossly.net/schemas/automation-recipe-v1.json. Pick trigger/condition/action types from the published schema, validate offline against it and online with POST /v1/automation/rules/validate-recipe, then import paused with POST /v1/automation/rules/import. Use when creating price-drop ladders, offer rules, ship-by reminders, notifications or other Crossly automations as JSON.
---

# Write and validate a Crossly automation recipe

A recipe is one automation rule as a JSON document:

```json
{
  "$schema": "https://crossly.net/schemas/automation-recipe-v1.json",
  "schemaVersion": 1,
  "name": "Nudge stale listings down 5% after 30 days",
  "description": "A small cut with a floor, so it keeps moving without you watching it.",
  "trigger":   { "type": "listing.age_reached", "config": { "ageDays": 30 } },
  "condition": { "type": "listing.price_above", "config": { "threshold": 25 } },
  "action":    { "type": "listing.price_drop",  "config": { "mode": "percent", "percent": 5, "floor": 12, "minDaysListed": 30 } }
}
```

Schema: https://crossly.net/schemas/automation-recipe-v1.json (JSON Schema draft 2020-12). Rules it enforces:

- Required: `schemaVersion` (the constant `1`), `name` (1-200 characters), `trigger`, `action`. Optional: `$schema`, `description`, `condition`, `platforms` (a platform filter for the whole rule).
- `additionalProperties: false` everywhere: a misspelt key fails validation.
- `trigger`, `condition` and `action` are each `{ "type": "<one of the listed types>", "config": { … } }`, and `config` must match that type's own keys exactly.

## Pick the types from the schema, never guess

Read the schema's `oneOf` lists for the full set and each `config`. Examples by category:

- **Triggers**: `schedule.cron` (`cron`, `timezone`), `schedule.daily` (`hourUtc`), `schedule.interval` (`intervalMinutes`), `listing.created`, `listing.sold`, `listing.liked`, `listing.age_reached` (`ageDays`), `listing.no_views_after` (`ageDays`, `maxViews`), `inbox.offer_received`, `inbox.message_received`, `order.shipped`, `order.delivered`, `order.ship_by_soon`, `order.unshipped_after` (`daysOverdue`), `inventory.low_stock` (`threshold`), `inventory.zero_qty`, `market.competitor_underprice`, `platform.disconnected`.
- **Conditions**: `listing.platform` (`platforms`), `listing.price_range` (`minPrice`, `maxPrice`), `listing.price_above` / `listing.price_below` (`threshold`), `listing.age_range` (`minDays`, `maxDays`), `listing.has_tags` (`tags`, `matchAll`), `listing.has_label` (`label`).
- **Actions**: `listing.price_drop` (`mode`, `percent`, `fixedAmount`, `floor`, `minDaysListed`), `listing.reprice` (`strategy`, …), `listing.timed_discount`, `listing.share_closet`, `listing.send_offer_to_likers` (`discountPercent`, …), `listing.auto_relist`, `listing.delist`, `listing.expand_platforms` (`targetPlatforms`), `inbox.send_thank_you` (`template`), `inbox.offer_auto_respond`, `notify.slack` / `notify.discord` / `notify.webhook` (`integrationId`, `template`), `notify.email_user` (`subject`, `body`), `crm.push_buyer` (`integrationId`), `account.toggle_vacation` (`enabled`).

Money in recipes follows the key names: the schema describes `fixedAmount` and `threshold` as USD amounts and `floor` as an absolute price (dollars, like listing prices), while `…Cents` keys (`floorCents`, `undercutByCents`, `ceilingCents`) are integer cents. Every repeating discount needs a floor, or it walks a price to nothing over a long listing life.

Ids the schema can't know (a Slack `integrationId`, a `cannedId`) must be the seller's real ids. Use an obviously invalid placeholder like `REPLACE_WITH_SLACK_INTEGRATION_ID` in shared recipes so an unedited import fails loudly.

## Validate in two steps

1. **Offline against the schema**: any draft 2020-12 validator (for example Ajv's `Ajv2020`), the recipe validator at https://crossly-dev.github.io/crossly-playground/, or the Crossly VS Code extension (files named `*.crossly-recipe.json`).
2. **Online against the seller's live catalog** (`automation:read`): `POST /v1/automation/rules/validate-recipe` with the recipe, or a bundle `{ "schemaVersion": 1, "recipes": [ … ] }`. It reports per-recipe `valid` / errors, catching things the schema can't (an integration id that doesn't exist, a type not enabled for the account). `GET /v1/automation/catalog` lists the supported `triggerType` / `actionType` / `conditionType` values with each `configSchema`.

```ts
const { valid, results } = await crossly.automation.validateRecipe(recipe) as { valid: boolean; results: unknown[] };
```

## Import

`POST /v1/automation/rules/import` (`automation:write`) takes one recipe or a bundle. **Imported rules arrive paused**; `?activate=true` turns them on at once, which you should only do after the seller has read the numbers. A partial import is a success: read both the created rules and the errors in the response.

```ts
await crossly.automation.importRecipes(recipe, { activate: false, idempotencyKey: crypto.randomUUID() });
```

- CLI: `crossly automation import-recipes --payload "$(cat my.crossly-recipe.json)"`
- MCP: `validate_automation_recipe`, then `import_automation_recipes` (`activate` defaults to false); `get_automation_catalog` first.
- Export existing rules: `GET /v1/automation/rules/{id}/export`, `GET /v1/automation/rules/export` (`automation:read`).

**Deprecation note.** The seller OpenAPI spec marks the `/v1/automation/rules/*` endpoints, including import and validate-recipe, as deprecated: "automation rules are workflows now. Use /v1/workflows". The recipe schema is still published and the endpoints still work, but new multi-step automations belong in workflows (`GET /v1/workflows/catalog`, `POST /v1/workflows/validate`, `POST /v1/workflows/import` for `crossly.workflow` documents), which is a different format from recipes.

## Ready-made recipes

44 validated recipes (pricing ladders, offers, fulfilment reminders, notifications) live at https://github.com/crossly-dev/crossly-recipes. Start from the closest one and change the numbers to the seller's own floors.
