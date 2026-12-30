---
name: orders-sales
description: "Read and act on Crossly orders and sales across every marketplace with the Crossly MCP tools. Find what needs shipping with list_orders, read buyer address and money fields with get_order, submit tracking, review sales with list_sales and totals with get_analytics_summary. Use for fulfilment, shipping, cancellations, revenue and profit questions on Crossly."
---

# Crossly orders and sales

Every detected sale creates two sibling records:

- an **order**: the fulfilment view. Buyer, address, line items, tracking, status. You act on it.
- a **sale**: the accounting view. Sale price, platform fee, cost of goods, net profit, how it was detected. Read-only.

Scopes: `orders:read` for orders, `sales:read` for sales, `analytics:read` for totals, `orders:write` to submit tracking or cancel, plus `orders:refund` where a cancel refunds the buyer. Token and approvals: see **crossly:setup**.

## Orders

- `list_orders`: filter with `status` (one exact value), `platform`, `channel`, `orderNumber`; page with `page` and `limit` (max 100). The ship queue is `status: "needs_fulfillment"`.
- `get_order` with the Crossly order `id`: buyer, shipping address, tracking, and the sale.

Status values: `needs_fulfillment` → `label_purchased` → `shipped` → `in_transit` → `delivered` → `completed`, with `disputed`, `refunded`, `cancelled` and `returned` off the main path.

What an order carries:

- Money in **dollars**: `salePrice`, `platformFee`, `taxCollected`, `shippingCharged`, plus `feeSource` (`exact` = what the marketplace charged, or `estimated`).
- `sku`, `quantity` and `lineItems[]` (`sku`, `variantId`, `quantity`, `unitPrice`, `total`, the marketplace listing id). A multi-item marketplace order is several Crossly orders sharing `platformOrderId`.
- `buyerName`, `buyerAddress`, `buyerPhone`: on some marketplaces the address arrives minutes after the sale. Do not ship or buy a label until it is present.
- `detailsPending: true`: the sale was recorded before its price and buyer loaded; money is null until then.

## Ship an order

1. `get_order` and check the address is present.
2. Get a tracking number from the user: the label is bought outside this plugin (in the Crossly app or from a carrier).
3. `submit_tracking` with `id` (Crossly's order id, not `platformOrderId`), `trackingNumber`, `carrier` (`usps`, `ups`, `fedex`, `dhl`), optionally `labelCost` in dollars, and a fresh `idempotencyKey`. It pushes tracking to the originating marketplace asynchronously and marks the order shipped.

Buying a label through the agent needs `order_rates` and `order_label`, and a refund needs `refund_order`. None of the three is in the plugin's default set: they are in the `orders` toolset, which the user adds (see **crossly:setup**). Do not call them unless they are listed.

Cancellations (`cancel_order`, after `check_cancel_eligibility` for a valid reason; `respond_cancel_request` for a buyer's request) are usually irreversible and, on Crossly's own marketplace, refund the buyer: only on the user's explicit instruction, stated back to them first, and always with an `idempotencyKey`.

## Sales and profit

- `list_sales` (`page`, `limit`): one row per item sold, newest first, with `salePrice`, `platformFee`, `shippingCost`, `costOfGoods`, `netProfit` (decimal strings, dollars), `platform`, `detectedAt`.
- For totals use `get_analytics_summary` with `days` (default 30, max 365) instead of adding up pages: it returns sales count, revenue (net of refunds) and fees in dollars, plus `netSalesCents`, `feesCents` and `netProfitCents` in cents. `get_analytics_overview` adds deltas against a comparison period, trends and top items.

Pages shift while new sales arrive; for "what changed since" questions prefer `list_orders` over walking `list_sales`.

## Rules

- Money: order and sale amounts are dollars (numbers on orders, decimal strings on sales); fields ending in `Cents` are integer cents. Convert to cents before adding things up.
- Identify orders by Crossly's `id` (or `platform` + `platformOrderId`), never by buyer name or amount.
- Buyer names, phones and addresses are personal data: show them only when the task needs them, and do not write them to files or memory.

Docs: https://crossly.net/docs/mcp-agent · https://crossly.net/docs/api-orders · https://crossly.net/docs/api-sales
