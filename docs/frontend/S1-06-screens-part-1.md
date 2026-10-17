# S1-06: inventory and warehouse screens, part 1

This is the historical first-half handoff. See [part 2](S1-06-screens-part-2.md)
for current startup, completed follow-up work, and verification evidence.

Implemented 14 October 2026 on `feature/inventory-warehouse-screens`.
This covers steps 1–5 of the agreed split: page interfaces, one typed display
dataset, populated inventory, and basic warehouse cards. Team agreement/review
has not been recorded; the interfaces below are the proposed handoff.

## Review the screens

From the repository root:

```sh
npm run dev -w frontend
```

Open `http://localhost:5173/screens.html`. Use All items and Warehouses in the
existing sidebar to switch between the populated examples. This preview uses
component state, not History routing; the normal application still renders the
health check. The preview hides the inherited unfinished Shelf explorer link.
No backend is needed and no API requests are sent by this preview.

`screens.html` is a development entry; Vite's normal build still uses `index.html`.
The preview and its fixtures are not imported by the production entry.

## Component handoff

- `InventoryPage` takes readonly `items: ItemView[]` and `warehouses: WarehouseView[]`.
  It displays each supplied item once, every location, exact coordinates,
  per-location quantities, optional metadata, and current warehouse-name lookups.
  The supplied arrays must represent the complete unfiltered collections for
  its global summary. Locationless items and missing warehouse references remain visible.
- `WarehousesPage` takes readonly `warehouses: WarehouseView[]` and optional
  `items: ItemView[]`. Pass the complete inventory for derived distinct-item/row
  counts; omit it when unavailable. Reported counts are always separately labeled.
- Both pages take optional `actions: ReactNode` for available header actions.
  `getItemHref(id)` / `getWarehouseHref(id)` optionally return a usable destination;
  omitted or undefined destinations render no record action. The parent owns
  routing and any link interception. No unfinished detail/form link is enabled by default.
- Mount a page inside the existing `AppShell`; it already owns the main landmark.
  Each page reuses `PageHeader` and design tokens. Pages import no fixtures, fetch,
  storage, or navigation controller.

D1 can replace `src/demo/fixtures.ts` with maintained display fixtures/state and
reuse or relocate `src/shared/utils/inventory.ts` without changing page props.
D2 can mount the pages on `/items` and `/warehouses` and supply usable destinations
once routing/detail views exist. No new runtime dependency was added.

## Fixtures and checks

The typed dataset manually normalizes the valid examples from `fixtures/api`:
IDs/coordinates/decimals become text, omitted nullable metadata/quantity becomes
null, location keys use JSON tuples, and warehouse names come from the shared
warehouse array. No runtime HTTP decoder or raw-JSON cast is involved.

It contains four items, three warehouses, and seven locations, including
multi-location records, shared positions, `03` versus `3`, leading-zero duplicate
barcodes, precise decimals, null/zero/negative quantities, a large textual ID,
missing metadata/unit, a locationless item, and unknown warehouse references.
The reported counts of 152/84 intentionally differ from the derived counts of 2/2.

Focused Node checks use the existing workspace `tsx` tooling until S1-03 supplies
the frontend test entry point:

```sh
node --import tsx frontend/tests/inventory.test.ts
npm run typecheck -w frontend
npm run build -w frontend
```

Verified on 14 October 2026: all four focused Node tests passed, frontend
typecheck/build passed, and the separate preview entry bundled successfully.
Vite SSR rendering checks confirmed four inventory rows, seven location entries,
exact quantities/barcodes, missing-warehouse and locationless-item fallback text,
separate warehouse counts, metadata-only cards, and no default unfinished actions.
Browser inspection was unavailable: Playwright has no installed Chrome and
Computer Use reports no available browsers. No visual/keyboard/zoom acceptance
or final screen screenshots are claimed by this part.

## Remaining second half

Steps 6–9 still require loading/empty/error and partial-failure presentations,
stacked narrow inventory records, full responsive/accessibility checks, application
routes/shared-state integration, and final screenshots/review/PR acceptance.
The initial warehouse grid adapts to width; the inventory table currently uses a
contained horizontal scroll region on narrow screens. Photographs, search, forms,
grid browsing, shelf explorer, and live API integration are later work.
