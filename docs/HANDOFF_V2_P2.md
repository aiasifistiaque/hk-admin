# HANDOFF V2 - P2 (panel: products, stock, accounts, reports, printing, settings, dashboard)

Branch `accounting-panel`. Dev: backend `PORT=5098 node --env-file=.env.local dist/server.js`; panel `NEXT_PUBLIC_BACKEND=http://localhost:5098 NEXT_DIST_DIR=.next-p2 npx next dev -p 3797`.

## Status
- HK-23 products + variants: built (product list with Show on site + variant rows `/items`, product page `/product-form`, `/items/edit/:id`). Browser-verified: list, toggle off (status flips in API), create with Generate variants, edit page. Not verified: image upload, services list/form, Change Prices/Import/Barcode re-check.
- HK-24 stock: stock list `/stocks` per variant x warehouse, Adjustment `/adjustments/new`, Transfer `/stock-transfers/new`. List + adjustment form rendered in browser; adjustment saved through the API; transfer form not exercised in the browser.
- HK-25 accounts: Chart of Accounts + Account Statement read `accounting/accounts` (merged duplicates hidden). New forms `/transactions/new` (Withdraw/Deposit/Transfer/Cash Out), `/expensetransactions/new` (Pay Expense, rows), `/incometransactions/new` (Incomes, rows). tsc only; not browser-verified. Payment Methods page unchanged (uses /paymentmethods CRUD). Vouchers and Clearing Cheque: not built (no backend model).
- HK-26 reports: report dashboard and runner are generic over `accounting/reports` so all 46 keys appear with Generate / Print (browser print of the paper) / Excel (CSV). API smoke of all keys run; see final report.
- HK-27: `/accounting-settings` page (tabs Invoice, Printer, Account, Inventory, Item, Trader, Purchase, Sale, Return/Exchange; saves one section to accounting-settings). `/sales/print/:id` now fetches the backend PDF in the Printer size and shows it. Dashboard has Online orders cards. tsc only.

## Sidebar requests for P1
- Settings entry -> `/accounting-settings` (currently `/settings` is the profile page).

## Notes
- Rewrites in panel.ts: items/products -> /product-list, stocks -> /stock-list, adjustments/new, stock-transfers/new, transactions/new, expensetransactions/new, incometransactions/new, accounting-settings.
- Test data left in the shared DB: adjustment ADJ-1129 and its undo; product "P2 Test Shoe" was deleted.
- Printer settings stored under `printer` {sale, order, receipt: 'a4'|'80'|'58', autoPrint}. Only the sale print reads it so far; menu Print items from P1 pass their own size.
