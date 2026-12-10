# Rules for this app (HK Lifestyle panel, a copy of mint-accounting)

## Modals: one shell, every time

Every modal uses the same design, and the container is one shared component. Don't build a modal from raw Chakra `Dialog.Root` / `Drawer.Root` parts, and don't make a page-local modal shell.

- **Forms and content:** `Dialog` → `DialogHeader` (title, `description`, `icon`) → `DialogCloseButton` → `DialogBody` → `DialogFooter`. Import them from `@/components/library`; the code lives in `src/components/library/components/table/table-components/menu-modals/`.
  - Pass `forceModal` for small dialogs.
  - The footer holds `DiscardButton` then the primary `Button {...styles.MODAL_BUTTON}`.
  - It's a centred dialog on a computer and a swipeable bottom sheet on a phone. You don't handle that yourself.
- **Confirm / delete:** `PromptDialog`, which renders through the same shell. Use `tone='default'` for anything that isn't a delete.
- **Spacing:** the header line and body/footer padding live in the shell (`MenuModalHeader` / `MenuModalBody` / `MenuModalFooter`). Fix a look there once, never per modal. If a modal needs something the shell can't do, add a prop to the shell rather than forking it.
- **Other apps:** these files started as identical copies of mint-accounting's (also in mint-tenant, mint-commerce, mint-panel and admin). This panel is its own app: change it here only, and keep the shell as it is.

## This panel

- One company, not a tenant panel: every call is `${NEXT_PUBLIC_BACKEND}/api/<path>` (`apiUrl()` in `src/components/library/config/lib/constants/panel.ts`); there is no project in an address.
- Data is HK's: field names follow the HK models (items, sales = Order, purchases, customers, suppliers…). The accounting specs (`src/components/library/accounting/*Specs.ts`, `rowTables.ts`, Worksheet) are written against HK routes.
- Tabs and single quotes; no bare prettier.
- Ports: panel 3796, backend 5096, local mongo 27996. Never point it at the production backend.
- Old Chakra v2 HK code to port is listed in `docs/HK_PORT_NOTES.md` (`git show main:<path>`).
