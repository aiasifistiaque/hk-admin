# Handoff V2, agent P2 (products, stock, accounts, reports, printing, settings)

## Status

| WO | State | Notes |
|---|---|---|
| HK-23 | built | Product list (`/items` -> `/product-list`) with Show on site switch and variant rows; product page with variant editor (Generate variants, per-variant images, sku, barcode, prices, opening stock). |
| HK-24 | in progress | `/stocks` -> `/stock-list` (per variant x warehouse, avg cost, value, history link). |
| HK-25 | not started | |
| HK-26 | not started | |
| HK-27 | not started | |

## Sidebar requests for P1

None so far. The backend nav already lists Product List, Service List, Stock List, Adjustment, Transfer.

## Notes

- `/items` and `/products` now rewrite to `/product-list`; `/stocks` to `/stock-list` (ACCOUNTING_PAGES in `constants/panel.ts`).
- Show on site = `PUT items/:id {status: published|draft}` (D10).
- Dev server for the panel uses `NEXT_DIST_DIR=.next-p2`.
