---
name: crossly-orders-sales
description: Read and act on Crossly orders and sales across every marketplace. List and page GET /v1/orders and GET /v1/sales, sync with updatedSince, read line items, buyer address and money fields, submit tracking, and react to order.created / sale.detected webhooks instead of polling. Use for fulfilment, shipping, bookkeeping, revenue reports or dropshipping integrations on Crossly.
---

# Read Crossly orders and sales

Every detected sale creates two sibling records in one transaction:

- an **order** (`/v1/orders`): the fulfilment view. Buyer, address, line items, tracking, status. You act on it.
- a **sale** (`/v1/sales`): the accounting view. Sale price, platform fee, cost of goods, net profit, how it was detected. Read-only.

Scopes: `orders:read` (orders), `sales:read` (sales), `fulfillment:write` to add tracking or mark shipped/delivered, `orders:refund` for `POST /v1/orders/{id}/refunds`. Auth and errors: see the **crossly-api-setup** skill.

## Orders

```ts
import { createClient } from '@crossly/sdk';
const crossly = createClient({ pat: process.env.CROSSLY_PAT! });

// GET /v1/orders?status=needs_fulfillment&limit=100
const { data } = await crossly.orders.list({ status: 'needs_fulfillment', limit: 100 }) as {
  data: Array<{ id: string; platform: string; platformOrderId: string; sku?: string; quantity?: number }>;
};
const order = await crossly.orders.get(data[0].id);       // GET /v1/orders/{id}
```

Query parameters on `GET /v1/orders` (from the spec): `page`, `limit` (max 100), `status`, `platform`, `channel` (`retail`, `wholesale`, `auction`, `live`, `world`, `pos`, `rental`), `details=pending`, `unlinked`, and `updatedSince` (ISO 8601: poll with the time of your last call to catch new orders and status or tracking changes).

Status lifecycle: `needs_fulfillment` → `label_purchased` → `shipped` → `in_transit` → `delivered`, with `refunded`, `disputed`, `cancelled` off the main path. Filter with an exact `status` value.

What an order carries:

- Money in **dollars**: `salePrice`, `platformFee`, `taxCollected`, `shippingCharged`, plus `feeSource` (`exact` = what the marketplace charged, or `estimated`).
- `sku`, `quantity`, and `lineItems[]`: `{ lineKey, listingId, inventoryItemId, platformListingId, sku, variantId, quantity, unitPrice, total }` (dollars). A multi-item marketplace order is several Crossly orders sharing `platformOrderId`, each with its own `lineKey`.
- `buyerName`, `buyerAddress`, `buyerPhone`: on session-based marketplaces (Poshmark, Mercari, Depop, Vinted…) the address arrives minutes after the sale. Don't ship until it is present.
- `detailsPending: true`: the sale was recorded before its price and buyer loaded; money is null and `lineItems` is `[]` until then.

## Sales

```ts
// GET /v1/sales?page=1&limit=100, newest first by detectedAt
let page = 1;
const sales: Array<{ id: string; platform: string; salePrice: string; platformFee: string; netProfit: string }> = [];
for (;;) {
  const res = await crossly.sales.list({ page, limit: 100 }) as { data: typeof sales };
  sales.push(...res.data);
  if (res.data.length < 100) break;        // /v1/sales omits pagination.total
  page += 1;
}
```

A sale has `salePrice`, `platformFee`, `shippingCost`, `costOfGoods` and `netProfit` (decimal strings, dollars), `platform`, `platformOrderId`, `orderId`, `listingId`, `inventoryItemId`, `detectedBy` (`webhook`, `extension_poll`, `email_fallback`, `health_sweep`, `manual`, …) and `detectedAt`. There is no endpoint for a single sale; use the linked order or page the list. For totals use the analytics endpoints (`crossly.analytics.summary()`) instead of summing pages.

Pages shift while new sales arrive. On a busy account, sync orders with `updatedSince` rather than walking `/v1/sales` page by page.

## Prefer webhooks to polling

Subscribe to `order.created`, `order.address_available`, `sale.detected`, `order.shipped`, `order.delivered`, `order.cancelled`, `order.refunded` and `refund.issued` (see the **crossly-webhooks** skill). `order.created` fires at once with `addressPending: true` when the address isn't known yet; `order.address_available` follows with it. Polling `/v1/sales` every 30 seconds spends 120 requests an hour for nothing.

## Fulfil

```ts
await crossly.orders.submitTracking(order.id,                 // POST /v1/orders/{id}/tracking
  { trackingNumber: '9405511899561234567890', carrier: 'usps' },
  { idempotencyKey: crypto.randomUUID() });
```

This pushes tracking to the originating marketplace asynchronously, marks the order shipped and fires `order.shipped`. If the label was bought through Crossly, tracking is submitted automatically. Other actions: `POST /v1/orders/{id}/refunds` (full or partial, scope `orders:refund`; the older `POST /v1/orders/{id}/refund` is deprecated), `POST /v1/orders/{id}/cancel` after `GET /v1/orders/{id}/cancel-eligibility`, `POST /v1/orders/bulk-mark-shipped`.

## Rules

- Money: order and sale amounts are dollars (JSON numbers on orders, decimal strings on sales); `…Cents` fields are integer cents. Parse into integer cents before you add things up.
- Dedupe on Crossly's `id` (or `platform` + `platformOrderId`), never on buyer name or amount.
- Treat buyer names, phones and addresses as personal data: don't log them, and keep them only as long as fulfilment needs.
- Send an `Idempotency-Key` on tracking, refund and cancel calls. A refund retried without one can double-refund.

Docs: https://crossly.net/docs/api-orders · https://crossly.net/docs/api-sales
