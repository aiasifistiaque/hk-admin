# HK-specific code from the old Chakra v2 panel (branch `main`) worth porting

The panel on this branch is a copy of mint-accounting (Chakra v3). The old panel is still in git: read any file with
`git show main:<path>` (the old tree is on `main`; the paths below are from it).

## Port in HK-08 (variants, stock, barcodes)
- `src/components/library/utils/inputs/VVariant.tsx`, `VStock.tsx`, `variantImageUtils.ts` — the product form's variant
  editor and per-warehouse stock. The shape they post (kept as it is): `hasVariant`, `variant[]`, `primaryStock[]`
  (see the backend's Item model).
- `src/components/library/store/slices/variantCartSlice.ts`, `components/library/page/order/{VariantOrderItems,PurchaseVariantProduct}.tsx`
  — how sale / purchase lines were picked per variant.
- `src/app/print-barcode/**` — the barcode sheet (A4 print, per product); replaced by Mint's `product-barcodes` page,
  made per item x variant.
- `src/app/purchases/add`, `src/app/sales/add` (+ `adds`, `edit/[id]`) — the old order forms; replaced by the worksheets
  (`accounting/Worksheet.tsx`) on `GET /api/accounting/lines`.

## HK-only pages reached through the generic table / form pages (HK-09)
custom-order, coupons, collections, brands, banners, contents, blogs, SEO, store locators, admins, adminroles/roles,
sidebaritems/sidebarcategories, clickevents, packages, organizations, companies.

## Dropped (replaced by the books' reports, `/accounting-reports/<key>`)
balance-sheet, profit-loss, trial-balance, sales-report, stock-report, item-sale-summary, top-items, customer-ledger,
supplier-ledger, customer-statement, supplier-statement, customer-transactions, todays-transactions, expense-report,
statement, chart.
