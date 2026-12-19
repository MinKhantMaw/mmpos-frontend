# POS frontend

React, strict TypeScript, and Vite foundation for a multi-tenant point of sale application.
The welcome page and `/dashboard` run without a backend. All dashboard figures
are mock examples shared across stores. Date ranges switch sample summaries,
charts and rankings. Refresh reanchors the example timestamps locally. Recent
receipts and stock alerts show the latest snapshot regardless of range.
The `/pos` terminal is a frontend demo. Search by translated product name, SKU
or barcode (try `885000000001` and press Enter). Carts are separate per store.
Manager decisions, payments, and receipts are simulated. Percentage discounts
round half up to whole kyats. Editing a cart discards its discount approval.
No stock is deducted. Carts and mock records are held in memory until reload;
there is no offline persistence or sync.

The catalog, categories, stock overview, adjustments and transfers share an
in-memory inventory store. The POS seed supplies initial product identities and
Yangon Downtown quantities. Other stores have separate quantities. New items
start at zero in every store. Apply adjustments to set quantities. Transfer drafts
do not reserve stock; completion checks the current balance again and moves both
quantities together. Cancellation has no stock effect.

Catalog edits, local image previews and movement histories reset on reload.
The POS and dashboard remain independent demos: catalog edits and stock changes
do not affect existing carts, POS availability or dashboard data.

`/suppliers` manages a mock supplier directory shared across stores. Changes
survive navigation but reset on reload. Supplier codes are generated per session.
Only the name is required; phone and email are checked when provided.
Suppliers referenced by any purchase order can be deactivated but not deleted.

`/purchases/orders` lists in-memory orders for the selected destination store.
Cards count all orders at that store; filters narrow only the table. Date bounds
include both local calendar days. Open an order to view its snapshots and status
history. Create drafts at `/purchases/orders/new` or edit a draft from its row.
The editor uses the creation date and requires at least one active product.
Saving shows the destination store's list. Cost overrides apply only to that order.
Drafts accept integer quantities and BigInt unit costs in MMK. Submission requires
at least one line. Orders progress from draft to pending to approved, and can be
cancelled before receiving begins. Confirm each action from the order list.
Approval is simulated; history records statuses and times, not manager identities.
Historical receipt examples are mock snapshots.
No purchase action changes stock. The supplier and purchase stores are wired
together in `src/features/suppliers/store.ts` to enforce reference protection.

`/purchases/history` is a read-only view of the same store's orders, including
drafts, received and cancelled orders. Filter by order date or search the saved
supplier and product snapshots. Select a PO number for line items and status history.

Use Ctrl+K or Cmd+K to find pages. Theme and language preferences persist locally;
the selected mock store and notification read states reset on reload. Sign out is a demo.
For deployment, configure the web server to serve `index.html` for client-side routes.

## Local development

The root package declares npm workspaces for future applications (`apps/*`)
and shared packages (`packages/*`). There are no child workspaces yet.
The frontend still runs from the repository root using the root lockfile.

Run `npm ci` on a fresh checkout, then `npm run dev` to start Vite.
The setup was checked with Node.js 22 and npm 10.

## Checks

- `npx tsc -b` checks both the application and Vite configuration.
- `npm run lint` runs Oxlint.
- `node --experimental-strip-types --test tests/pos.test.mjs tests/inventory.test.mjs tests/suppliers.test.mjs tests/purchases.test.mjs`
  runs the terminal, inventory, supplier and purchase checks on Node 22.6+.
- `npm run build` checks types and builds the production bundle in `dist`.
- `npm run preview` serves the built bundle locally.

## Source layout

`@/` resolves to `src/` in TypeScript and Vite. As modules are introduced, keep
layouts, providers, and routing in `app/`, domain code in `features/`, and shared
UI in `components/`. Keep mock and API implementations in `services/` and
IndexedDB persistence in `database/`.

## Styling

Tailwind v4 runs through `@tailwindcss/vite`. Define semantic colors in
`src/index.css` and use utilities such as `bg-card text-card-foreground`.
Light is the default; set the `dark` class on `<html>` for dark mode.
Inter and Noto Sans Myanmar are bundled locally. Mark Myanmar text with `lang="my"`.

The shadcn CLI reads `components.json`. Use `npx shadcn@latest add <component>`
to add TypeScript components under `src/components/ui`. Import them via
`@/components/ui/<component>`.

## Component conventions

- The New York v4 primitives are adapted from [shadcn/ui](https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/new-york-v4/ui)
  under its [MIT license](src/components/ui/LICENSE.md). Import shared compositions from
  `@/components/shared/<kebab-case-name>`. `SearchField` is the search input.
- Use `type-page-title`, `type-section-title`, `type-card-title`, `type-body`,
  `type-secondary`, `type-label`, `type-table`, and `type-helper` for typography.
- Pass translated labels to components. Common defaults use the English and Myanmar
  dictionaries under `src/locales`. The app provides tooltips and a Sonner toaster.
- `ConfirmDialog` is controlled. Close it in `onConfirm` on success; use `pending`
  while work is in progress. `onOpenChange` handles dismissal.
- `DataTable` takes a stable `rowKey` and typed columns with `id`, `header`, and
  `cell`. Compose pagination outside the table.
- `formatMMK`, `formatNumber`, `formatDate`, and `formatDateTime` from `@/utils/format`
  accept `en` (default) or `my` as the second argument. Dates use local time.
