# HK v2 panel: agent P1 (shell, sales, purchases, payments, online orders, traders)

Branch `accounting-panel`. Local run: backend `PORT=5097 node --env-file=.env.local dist/server.js`, panel
`NEXT_DIST_DIR=.next-p1 NEXT_PUBLIC_BACKEND=http://localhost:5097 npx next dev -p 3798`.

## Status

- HK-18 shell like DiziCashier: done (commit "HK-18: DiziCashier shell")
- HK-19 Receive Payment / Give Payment: built, verified on Receive and Give against the HK-12 routes (see notes)
- HK-20 online orders: list + detail built; status route and PDF waiting for backend HK-13 / HK-14
- HK-21 sales / purchases parity: not started
- HK-22 traders: not started

## Where things are

- Sidebar: `components/library/accounting/nav.ts` (`hkNav`, applied in `useSidebarNav` when `IS_ACCOUNTING_PANEL`). The
  backend list is kept; its "Online store" group is replaced by **Online Orders** and **Website**. A page another agent
  adds goes in `ADDED` (per group) or a new `section(...)` there. P2: list the entries you need below and they go in.
- Header: `menu/AccountingHeader.tsx` (`ADD_NEW`, company name = `APP_NAME`).
- Lists: `accounting/listSpecs.ts`. New: `ListQuick.tone` colours a status tab; `ListSpec.menu` is the row Action menu in
  the panel's words (used by `ServerPage`); menu item type `print-pdf` `{ kind, size }` opens the backend PDF; a
  `custom-redirect` `href` may use `{field}` / `{customer._id}` of the row.
- PDFs: `accounting/pdf.ts` (`fetchPdf`, `openPdf`, kinds sale, purchase, quotation, sale-return, purchase-return,
  exchange, order, receipt, po; sizes a4 / 80 / 58). Every Print button goes through it.
- Receive / Give Payment: `accounting/PaymentPage.tsx`, pages `app/receive-payment`, `app/give-payment`; addresses
  `/customerpayments/new` and `/supplierpayments/new` (panel.ts `accountingPagePath`) with `?customer=&sale=` /
  `?supplier=&purchase=`. API: `store/services/paymentsApi.ts`.
- Online orders: `accounting/OnlineOrders.tsx`, `OrderDetail.tsx`, `orderUi.tsx`; API `store/services/onlineOrdersApi.ts`;
  pages `app/online-orders`, `app/online-orders/[id]`.

## Needs from backend (B)

- Online orders list: the page calls `GET /api/accounting/orders?status=&page=&limit=&search=` returning
  `{ doc, totalDocs }` and `GET /api/accounting/orders/counts` returning `{ counts: { pending: n, ... } }` (or the map
  itself). On a 404 it falls back to the sales list filtered to orders with no `addedBy` (client side paging, counts
  computed in the browser), so it works today but is limited to the newest 500 sales.
- `PUT /api/accounting/orders/:id/status` body `{ status, note, courier?, trackingId? }`; the order detail reads
  `statusHistory[] { status, at, note, by? }`, `courier` (string or `{ name, trackingId }`), `trackingId`.
- `GET /api/accounting/pdf/:kind/:id?size=` (HK-13): every Print / Save & Print button; `receipt` takes the receipt `_id`
  returned by receive-payment / give-payment.

## Notes

- Receive Payment verified locally: two sales ticked (0099 due 500, 0101 due 900) filled amount 1,400, Save dropped both
  dues to zero and the customer's journal balance from 26,025 to 24,625.
- The Receive Payment attachment field is not built (no upload on that page yet).
- `panel.ts` (route aliases, own pages) was committed together with P2's HK-23a commit fadcb47 (it was a shared edit).
