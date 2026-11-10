# Frontend

React app written in TypeScript, built with Vite.

## Getting started

```sh
npm install
npm run dev -w frontend
```

Run these commands from the repository root. The default entry loads live data;
start the backend on port 3000 as well (or use `npm run dev` for both workspaces).
`/` redirects to `/items`. Both `/items` and `/warehouses` load collections through
the existing Vite `/api` proxy to `http://localhost:3000`.

Open `/demo.html` for the explicit, frontend-only demo. It keeps the existing
local forms/actions, uses in-memory navigation, makes no API requests, and resets
to the fixtures on reload. `/screens.html` remains the development presentation
preview. Live request failures never fall back to demo records.

### API-01 integration boundary

`main.tsx` mounts `LiveApp`. `app/useLiveInventory.ts` owns independent reads for
`/api/items` and `/api/warehouses` using `shared/api/useCollection.ts`. Each exposes
`state` (`loading`, `ready` with raw `data`, or `error`) and `retry()`. Retrying one
collection leaves the other alone; navigation keeps both resources mounted and
unmounting cancels outstanding reads. HTTP, network, JSON and non-array response
failures are shown with a retry action. A successful empty array is a loaded
collection with count zero.

API-01 supplies raw collections. The inventory integration now decodes those responses into the live
inventory screen described below. Warehouse cards/forms belong to a separate integration ticket; this
branch retains the warehouse collection foundation. Live backend search, item
details, photos and item writes remain separate tickets. Item editing and warehouse
deletion remain visibly disabled; their demo behaviors remain available.

Both `index.html` and `demo.html` are build entries. The existing `app/App.tsx`
continues to compose the demo routes; subsequent feature tickets can consume the
raw live resources without changing those preview behaviors.

### Warehouse list, create, and edit integration

Open `/warehouses` for validated server-backed cards. Add warehouse opens
`/warehouses/new`; Edit opens `/warehouses/:id/edit` and reads fresh detail before
initializing the form. The backend's text IDs/counts are decoded without rounding
large identifiers. Item-derived counts remain unavailable until item records are
decoded by their integration ticket.

POST sends trimmed name/location; PATCH sends changed fields only. A 201/200
acknowledgement is sufficient even without a returned record. Saves refresh the
warehouse collection and return to the actual origin. Rejected saves keep the
draft; pending writes prevent duplicate submission and silent departure. Unknown
write outcomes require explicit review and a fresh warehouse list before another
attempt. A confirmed save followed by a failed refresh stays labeled as saved.

See [backend setup](../backend/README.md). No credentials are included; copy
`backend/.env.example` to `backend/.env` and configure your local PostgreSQL database.

### Development tooling

Vite is pinned to 7.3.7 in the frontend and in the root npm overrides so the
dev server, React plugin and Vitest resolve the same Vite version. Mixing a
Vite 7 dev server with a plugin resolving Vite 8 causes a blank page and
`Missing field moduleType` from `builtin:vite-react-refresh-wrapper`.
After updating dependencies, restart Vite. Use `npm ci` from the repository
root to restore the committed lockfile if an existing installation has drifted.
The screen test suite checks client transforms with Fast Refresh enabled;
production builds and SSR alone do not exercise this failure.

## Structure

```
index.html             # app HTML entry
demo.html              # explicit interactive demo entry
screens.html           # development screen-preview entry
src/
  main.tsx             # mounts React into #root
  index.css            # imports design tokens and global styles
  app/                 # App root, fallback page, page titles, route focus
    routing/           # React Router routes, query helpers, navigation contracts
  features/
    inventory/         # InventoryPage + components/ (summary, table, rows, locations) and lib/
    warehouses/        # WarehousesPage + components/ (card, icon) and lib/
  shared/
    ui/                # one folder per reusable component (tsx, css, types side by side)
    model/             # DTO, display, error, resource-state and navigation types
    contracts/         # interfaces for planned components (form fields, dialog)
    lib/               # small shared helpers (click handling, warehouse lookup)
    styles/            # design tokens and baseline styles
  demo/                # typed fixtures, shared state/actions, and screen previews
tests/                 # focused Node/SSR checks using workspace tooling
fixtures/api/          # synthetic API contract proposals (backend review pending)
public/                # static files served as-is
```

Import across folders with the `@/` alias (`@/shared/ui`, `@/features/inventory`);
use relative imports only inside the same feature or component folder. Each
component imports its own CSS file; class names follow `.block__element`.

### Where new code goes

Place code next to its narrowest owner; promote it only when a second owner needs it.

| Scope                                  | Components                    | Hooks                    | Plain functions        |
| -------------------------------------- | ----------------------------- | ------------------------ | ---------------------- |
| One component                          | its folder                    | its folder               | its folder             |
| One feature                            | `features/<name>/components/` | `features/<name>/hooks/` | `features/<name>/lib/` |
| Several features, no feature knowledge | `shared/ui/<Name>/`           | `shared/hooks/`          | `shared/lib/`          |
| Whole app (routing, page focus)        | `app/`                        | `app/` or `app/routing/` | `app/`                 |

- A hook calls React hooks (`useState`, `useEffect`, …); everything else is a plain
  function in `lib/`, so it can be unit-tested without React.
- One hook or helper per file, named after its export (`useItemSearch.ts`,
  `formatQuantity.ts`).
- Promote to `shared/` only when the code has no item- or warehouse-specific logic.
- Export from a feature's `index.ts` only what other folders use.
- API requests and decoding (Sprint 5) go in `features/<name>/api/`, or
  `shared/api/` for the common HTTP client; data hooks in `hooks/` call them.

## Shared data contracts (S1-01)

Import types from `src/shared/model`. Read DTOs describe the API boundary;
display models use text IDs/coordinates/decimals and normalized nullable fields.
These are compile-time contracts. API-01 provides collection transport; the inventory integration
validates backend records and maps them to the live inventory display models.

See the [contract handoff](../docs/frontend/S1-01-contracts.md) for state invariants,
open API questions, and the [fixture proposal](fixtures/api/README.md). Backend
fixture agreement and real-service integration are still pending.

From the repository root, validate frontend changes with:

```sh
npm run typecheck -w frontend
npm test -w frontend
npm run build -w frontend
```

## UI foundation (S1-02)

The demo pages reuse the BitPoint shell, design tokens, semantic landmarks,
skip link, breadcrumbs, and compact navigation. Unfinished shelf/form
destinations stay out of the menus. Invalid IDs, unmatched paths, and declared
but unfinished routes have local fallback pages; no invalid API call is made.

See [S1-02 UI foundation](../docs/frontend/S1-02-ui-foundation.md) for component
conventions, route ownership and typed field/status/dialog contracts. Route
declarations are matched by `app/routing/routes.ts`; React Router handles
client navigation and Back/Forward. Item details now support route-backed dialogs.
Query filters are implemented through S3-06 (see below). Item editing protects dirty forms through
React Router's blocker and a conditional beforeunload listener.

## Inventory and warehouse screens (S1-06)

Both pages accept readonly display data, optional header actions and usable-link
callbacks, and an optional `StatusPanelProps` presentation. Omit warehouse data
on inventory or item data on warehouses to show partial availability without
inventing zero counts. Loading/initial error hide unavailable records; stale
errors retain provided snapshots and timestamps. Empty data has a distinct state.

Open `/screens.html` on the dev server. Select either screen and ready, empty,
loading, error, partial, or stale. Retry restores the ready example synchronously;
it tests presentation and the callback, not actual network recovery. These
development controls are not part of the normal build entry.

The normal entry loads live collections. Typed demo fixtures are used only by
the explicit demo/preview entries. The sections below describe those existing
demo features, not live API integration.
See the [part 2 handoff and evidence](../docs/frontend/S1-06-screens-part-2.md) and
[original part 1 handoff](../docs/frontend/S1-06-screens-part-1.md).

## Local inventory actions (S2-01)

`DemoInventoryProvider` owns items and warehouses above the router. Route
containers use `useDemoInventory()` to read current records and access
`actions.createItem/updateItem/deleteItem/createWarehouse/updateWarehouse/deleteWarehouse`.
They pass data and callbacks into reusable feature components.

Callbacks are synchronous and accept validated, normalized domain values.
Creation returns an integer-text ID; edits accept only supported changed fields;
deletion returns whether a record was removed. Local prerequisite failures throw
`DemoActionError`. Raw form validation/normalization belongs to S2-03 and the form
tasks. No HTTP, artificial delays, or browser persistence is involved.

See [S2-01 handoff](../docs/frontend/S2-01-local-actions.md) for input contracts,
deletion rules, and checks. `npm test -w frontend` includes the action tests.
With Vite running, `/tests/demo-provider.html` runs browser lifecycle checks for
batched actions, client navigation, deletion, and reset on remount; it displays
PASS or FAIL and is excluded from the production entry.

## Item details (S2-02)

Inventory detail links open `/items/:itemId` in a native dialog over the mounted
collection. Direct/new-tab links and reloads render the same detail content as a
standalone page. Both read current demo records and show all locations, metadata,
and photo placeholders. Close/Escape/Back restore the origin URL, scroll and
initiating link, with a heading fallback when that link is gone.

The app uses `createBrowserRouter`/`RouterProvider`. Origin metadata is accepted
only for a recorded navigation in the current mounted app session. No custom
History subscriptions or inventory loaders/actions were added.

Edit opens the scalar form; Delete remains disabled until its confirmation task.
`/screens.html` includes item-detail ready,
missing (empty), loading, error and warehouse-lookup-unavailable examples.
See [S2-02 handoff](../docs/frontend/S2-02-item-details.md) for scope and checks.

## Scalar item editing (S2-05)

`/items/:itemId/edit` uses React Hook Form and Zod for the five supported scalars.
Details → Edit → Save/Cancel replaces the route and retains a validated dialog
origin. Direct entry is standalone. Save updates current demo records, announces
demo feedback, and returns to details. Nicknames, locations, quantities, and
photographs stay read-only.

Errors appear beside fields and in a focused linked summary. Defaults stay fixed
until explicit Reload and discard or successful completion. Dirty Cancel, Escape,
links and Back/Forward use one native discard dialog; Keep editing retains the
mounted draft. Reload/close protection is best-effort and stores nothing.

`buildItemChanges` keeps demo decimals as text; `buildItemPatch` derives only
normalized differences and safely converts changed prices for future integration.
Blank optionals clear to null, zero stays zero, and equivalent decimal formatting
does not create a change. An untouched precise read price is never rounded.

`/screens.html` includes edit loading, missing, read-error, partial, stale,
pending, rejected, and uncertain presentations. These are UI previews only.
With Vite running, `/tests/item-edit.html` runs the form/router lifecycle checks
and reports PASS or FAIL. The focused schema/diff tests run in `npm test -w frontend`.
See [S2-05 handoff](../docs/frontend/S2-05-item-editing.md) for evidence and limits.

## Local search selector (S3-01)

`selectItemsBySearch(items, { q, searchMode })` is available from
`@/features/inventory`. It provides pure local substring matching for all, name,
nickname, barcode and serial modes while retaining source order and full records.
Blank queries return the complete source. Matching trims query edges, ignores
case, preserves leading zeros and keeps duplicate barcode matches.

The [S3-01 handoff](../docs/frontend/S3-01-local-search.md) documents the exact demo
assumptions and selector checks included in `npm test -w frontend`. Search controls,
screen composition, filtering and sorting remain the subsequent Sprint 3 tasks;
these demo rules do not define live backend matching.

## Cascading location filters (S3-06)

Inventory now supports warehouse, row, bay and position filters with exact labels,
unknown selections, parent-scoped options and Back/Forward restoration.
Clear filters preserves search/mode/view/sort; the combined reset also clears
search/mode. Results show matching locations and details retain every location.

Inventory search is available on `/items` only; use its Warehouse filter to
search within a warehouse. Dedicated `/warehouses/:warehouseId` inventory
routes and their card links are deferred. The `/warehouses` collection and
warehouse creation/editing remain available.

See [S3-06 behavior and acceptance](../docs/frontend/S3-06-location-filters.md)
for contracts, automated evidence and the pending native-browser checks.

## Live inventory integration

`/items` renders real item records and every recorded storage location. It reuses
the inventory screen's local search, URL filters, sorting and responsive layout.
Refresh inventory rereads the item collection; warehouse lookup errors have an
independent Retry and retain warehouse IDs in the table. Loading, errors, empty
data and no matching results are distinct. No failure falls back to demo data.

See [live inventory read contracts and verification](../docs/frontend/live-inventory.md)
for nullable SQL aggregate handling, precision limitations and acceptance evidence.
