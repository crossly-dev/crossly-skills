---
name: crossly-crosspost
description: Crosspost a listing to several marketplaces (Poshmark, eBay, Mercari, Depop, Etsy, Grailed, Vinted, Whatnot, Shopify and more) through the Crossly API. Create the inventory item, POST /v1/listings with platforms + data, read jobs and skipped, poll platformListings until each platform is live or failed, then update (PATCH) or delist (DELETE). Use when code or an agent needs to publish, reprice, edit or delist Crossly listings.
---

# Crosspost a listing with Crossly

Crossposting is **asynchronous**. `POST /v1/listings` saves the listing at once and queues one job per platform; Crossly's servers then publish through each marketplace's API, or through the seller's connected session for marketplaces without one. You learn the outcome by reading the listing's `platformListings`, not from the create response.

Scopes: `inventory:read`/`inventory:write` for the item, `listings:write` to crosspost, edit and delist, `listings:read` to poll. Setup, auth and error handling: see the **crossly-api-setup** skill.

## 1. Check what the seller has connected

You can only crosspost to platforms the seller connected: `GET /v1/accounts` (session platforms) and `GET /v1/connections` (OAuth platforms). SDK: `crossly.accounts.list()` and `crossly.accounts.listConnections()`. A target that isn't connected fails its own job; the others still run.

Platform ids in `@crossly/sdk`'s `Platform` type: `poshmark`, `mercari`, `depop`, `grailed`, `vinted`, `whatnot`, `vestiaire`, `offerup`, `facebook`, `ebay`, `etsy`, `shopify`, `amazon`, `walmart`. The API also knows `crossly` (the seller's own Crossly store).

## 2. Create the inventory item first

Link the listing to an inventory item. Without one nothing decrements when it sells, the sale cascade can't delist the other copies, and the item has no cost basis.

```ts
import { createClient } from '@crossly/sdk';
const crossly = createClient({ pat: process.env.CROSSLY_PAT! });

const item = await crossly.inventory.create({            // POST /v1/inventory
  defaultTitle: "Vintage Levi's 501s, dark wash",
  defaultPrice: 48,                                       // dollars
  brand: "Levi's",
  size: '32x32',
  condition: 'good',
  images: ['https://cdn.example.com/jeans-1.jpg'],
}, { idempotencyKey: crypto.randomUUID() }) as { id: string };
```

Alternatively send `createInventoryItem: true` with no `inventoryItemId` and the item is created from `data` (it counts toward the plan's monthly new items).

## 3. Crosspost

```ts
const res = await crossly.listings.create({               // POST /v1/listings
  inventoryItemId: item.id,
  platforms: ['poshmark', 'mercari', 'depop', 'ebay'],    // 1-15 platform ids
  data: {
    title: "Vintage Levi's 501 Selvedge, 32x32",
    description: '1990s Big E redline, hemmed to 32.',
    price: 84,                                            // dollars
    tags: ['denim', 'vintage'],
    weightLb: 2,                                          // see "Package weight"
    platformOverrides: { ebay: { categoryId: '11483', listingDuration: 'GTC' } },
  },
  clientReferenceId: 'SKU-LEV-501-3232',                  // optional: a repeat returns existing: true
}, { idempotencyKey: crypto.randomUUID() }) as {
  listing: { id: string };
  jobs: { platform: string; jobId: string }[];
  skipped: { platform: string; reason: string; code?: string | null }[];
  warnings?: { code: string; message: string; field?: string | null }[] | null;
};
```

The response is `{ listing: { id }, jobs: [{ platform, jobId }], skipped: [{ platform, reason, code }], bulkJobId?, clientReferenceId?, existing?, warnings? }`:

- `jobs`: one dispatched job per accepted platform.
- `skipped`: platforms refused before a job was queued, with the reason, for example `validation_error` "Add a weight before listing" (details code `weight_required`) or `dropship_not_allowed_on_platform`. The listing itself was still created as a draft. Fix the cause and crosspost again.
- `warnings`: soft problems that never block the write (`item_specifics_invalid`, `aspect_required_missing`, `ebay_field_mapped`, `ebay_field_ignored`, `description_truncated`, …). Treat unknown codes as informational.

`422 dropship_not_allowed_on_platform` means every target refused the item. `402 plan_limit_reached` means nothing was written.

Same call over HTTP:

```bash
curl -X POST https://crossly.net/api/v1/listings \
  -H "Authorization: Bearer $CROSSLY_PAT" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"inventoryItemId":"<uuid>","platforms":["poshmark","mercari"],"data":{"title":"Levi 501","price":84}}'
```

## 4. Wait for each platform

There is no job-status endpoint to poll. Poll `GET /v1/listings/{id}` and read `platformListings[]`: each row has `platform`, `status` (`pending`, `active`, `sold`, `delisted`, `ended`, `failed`), `platformListingId`, `platformListingUrl` and `errorMessage` when it failed.

```ts
async function waitForLive(listingId: string, platforms: string[], timeoutMs = 120_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const listing = await crossly.listings.get(listingId) as {
      platformListings: { platform: string; status: string; errorMessage?: string | null }[];
    };
    const rows = new Map(listing.platformListings.map((p) => [p.platform, p]));
    const pending = platforms.filter((p) => !['active', 'failed'].includes(rows.get(p)?.status ?? ''));
    if (pending.length === 0) return listing;
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error('Timed out waiting for the crosspost to settle');
}
```

Poll gently (every few seconds, with a timeout): reads count against the 1,200/min quota. The listing's own `status` stays `draft` until at least one platform succeeds. Report per platform: a `failed` row does not undo the platforms that went live.

## 5. Edit, reprice, delist

- **Update**: `PATCH /v1/listings/{id}` with `{ "changes": { "price": 78 }, "platforms": ["poshmark"] }` (`data` is an alias of `changes`; sending both is a 400). Omit `platforms` to update everywhere it is live. SDK: `crossly.listings.update(id, { changes, platforms })`. Returns `{ jobs }`; poll the same way.
- **Delist**: `DELETE /v1/listings/{id}`, optionally `?platforms=poshmark,depop`. SDK: `crossly.listings.delist(id)`. You never need to delist after a sale: the sale cascade delists the other platforms itself.
- **Many listings**: `POST /v1/listings/bulk` (up to 50 creates, a result per item), `POST /v1/listings/bulk-update`, `POST /v1/listings/bulk-delist`, `POST /v1/listings/bulk-relist`. Bulk jobs return a `bulkJobId` and run in the background. On a Free plan (15 writes a minute) batch instead of looping.
- **Sync**: `GET /v1/listings?updatedSince=<ISO 8601>` returns rows changed since then, oldest change first; `?sku=` finds a listing by SKU.

## Package weight

A weight (`weightLb` / `weightOz` in `data`, or on the inventory item) is required when a label will be priced from the package: `whatnot` and `vinted` always, `crossly` and `ebay` on a calculated shipping policy, `mercari` and `depop` for their prepaid shipping. Missing it puts that platform in `skipped` with `details.code: "weight_required"`.

## Rules

- Always send an `Idempotency-Key` on create, update and delist: a retried create without one double-lists.
- Go through `/v1/listings`; never call a marketplace directly for something Crossly listed, or the sale cascade breaks.
- Prices in `data` are dollars. Listing rows return `price` as a decimal string (`"84.00"`).
- Image caps are per platform (Poshmark 16, Depop 4, eBay 24); extra images are dropped from the end.

Docs: https://crossly.net/docs/api-listings
