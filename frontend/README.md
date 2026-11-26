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

### Live data boundary

`main.tsx` mounts `LiveApp` inside a `QueryClientProvider`. Item lists/searches and
warehouse lists, lookups, catalog lists and edit reads use the shared Axios client and TanStack
Query cache. The demo entry keeps
local data and does not require the backend or a QueryClient.

`shared/api/client.ts` owns the Axios `/api` client and 30-second timeout.
`shared/api/request.ts` handles expected statuses, safe errors, cancellation and
unparsed acknowledgements. Item and warehouse resource functions validate unknown JSON
with Zod; the cache stores validated read records and selectors derive views.

Item list/search and warehouse queries use a 30-second stale time, five-minute garbage collection,
explicit Retry and no focus refetch. Failed same-key refreshes retain previous
data with a timestamp. Entering an edit form always waits for a fresh detail read;
cached data cannot initialize it after a failed read. Drafts remain fixed while
editing, including when the cache updates in the background.

Create/edit mutations do not retry or queue offline. Bodyless POST 201 and PATCH
200 acknowledgements succeed without a returned record. Confirmed saves invalidate
item and warehouse lists/details; a failed refresh stays distinct from a failed save.
Unknown outcomes require explicit review before another attempt. Photo edits can
fetch the current item and photos for inspection within the open form; uncertain
creation uses the inventory review flow.

Live Add/Edit item forms use `POST /api/items` and `PATCH /api/items/:id`.
Manufacturer and device-type dropdowns share the management page's catalog
queries, display names, and submit numeric IDs. Both item forms have a separate
**Manufacturer and device type** section. Enter a new name beneath its dropdown
and choose **Add** (or press Enter); the saved name is selected automatically
without submitting the item or resetting its draft.

The sidebar has separate **Manufacturers** and **Device types** pages with inline
creation, renaming, and confirmed deletion through the existing catalog APIs.
Names still used by items cannot be deleted. Successful item creation closes the
form without a success notification; save failures and failed refreshes keep
recovery feedback. Catalog read failures retain Retry controls.

Current item GET responses supply catalog names without IDs. Edit preselection
uses one exact name match in the corresponding catalog; unresolved or unchanged
metadata is never silently cleared. A serial number requires both selections
and at most one storage location. Locations and nicknames remain
read-only during editing. Live photo editing is described below. Item and warehouse deletion remain outside the live
integration. Both `index.html`
and `demo.html` are build entries; API failures never fall back to demo fixtures.

This checkout includes the backend team's APIs synchronized from `develop`.
Run `npm run dev` from the repository root to start both workspaces, using your
local backend configuration and a migrated database. Older local item tables
with text catalog columns need the backend team's migration before they can
persist catalog IDs; merging backend source does not migrate the database.

### Item photos in live forms

Create item supports selecting multiple photos, previewing them, and removing
selections before saving. Edit item shows every saved photo and supports additions,
removals, replacements, and undo before Save. Photo-only changes enable Save and
trigger the unsaved-change guard. Files remain in memory while the form is open;
preview object URLs are released when selections change or the form closes.
The demo forms retain their existing behavior without photo uploads.

Supported files are JPEG, PNG, and WebP, with `.jpg`, `.jpeg`, `.png`, or `.webp`
extensions and the corresponding supported MIME types. Each file may be at most
5 MiB, and each save may upload at most 10 new files; this is not a limit on the
total number of stored photos. Filenames must contain 1–255 characters without
slashes. Duplicate selected filenames are rejected. To reuse a saved filename,
explicitly replace or remove that saved photo.

Requests without files use JSON, including removal-only edits with `removeImages`.
Requests with files use `FormData`, appending each file under `images`. Structured
fields such as `locations`, `nicknames`, and `removeImages` are JSON strings within
the multipart body. The browser supplies the multipart boundary. This changes
the request encoding, not the POST 201 / PATCH 200 acknowledgement handling.

One Save handles an edit containing both a field clear and uploaded files. After
local validation, it sends all changed item fields in a JSON PATCH first so cleared
values remain actual `null` values. Only after confirmation does it send files and
photo removals together in a multipart PATCH. A replacement's old filename and new
file stay in the same request, even when both filenames are identical.

If clearing only the price succeeds and the photo upload is rejected, the form
shows **“Price cleared. Photo upload failed.”** The file and pending photo changes
remain selected. **Retry photo upload** sends only the remaining photo request
unless the user makes further field changes. Cancel discards pending changes;
it does not undo the acknowledged price update. Saving disables repeated submits.

An unconfirmed photo edit requires **Check saved photos** before retrying. The
form fetches current item fields and fresh image URLs for inspection, then offers
**Use current server item** or **Allow retry of pending photos**. Matching filenames
alone do not prove that a replacement succeeded. An unconfirmed first field PATCH
also requires review before uploading. Confirmed saves refresh list and detail
queries; image URL revisions refresh same-name replacements while API operations
continue to use the original filenames. A failed refresh does not turn an
acknowledged write into a rejected upload.

See the [photo implementation and verification notes](../docs/frontend/item-edit-create-delete.md#photo-implementation-status)
for the automated checks and manual verification record.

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

`/items` renders real item records and every recorded storage location. Text search
uses the backend; location filters, sorting and the responsive layout remain local.
Refresh inventory rereads the full collection and the active search (once each);
warehouse lookup errors have an
independent Retry and retain locations when warehouse names are unavailable. Loading, errors, empty
data and no matching results are distinct. No failure falls back to demo data.

See [live inventory read contracts and verification](../docs/frontend/live-inventory.md)
for nullable SQL aggregate handling, precision limitations and acceptance evidence.
That document records the earlier collection-only integration; the live search
behavior below supersedes its local-search and item-refresh descriptions.

Warehouse IDs are retained only in API data, route parameters, option values and
record keys. Visible cards, location groups, warehouse filters, scoped headings
and item-create options use warehouse names/physical locations. Missing metadata
shows “Warehouse name unavailable” without hiding the item's coordinates or quantity.

## Manufacturer and device-type creation forms

On the development server, open `/screens.html` and choose **Manufacturer form**
or **Device type form**. Choose ready, pending, rejected, or uncertain, then click
**Add manufacturer** or **Add device type**. Preview saves make no API requests
and do not add records to item dropdowns.

The two modal components accept `onSave({ name }): Promise<void>`, `onSaved()`,
`onCancel()`, and optional `onReview()` callbacks. Names are required and trimmed.
The parent owns persistence and should refresh its collection after a successful
save. `onCancel` must navigate through a React Router data router so the shared
unsaved-draft guard can run. An uncertain `ApiRequestError` blocks further saves
until the user reviews the collection through `onReview` (defaults to `onCancel`).

The previews use isolated callbacks without API requests. Catalog creation in the
live app depends on the backend team's existing APIs; this branch does not add
backend routes, schemas, or migration commands.

### Live catalog integration

The live app links to **Manage manufacturers and device types** (`/reference-data`).
It uses the backend team's existing endpoints on `develop`:

| Operation            | Endpoint                                 | Response                      |
| -------------------- | ---------------------------------------- | ----------------------------- |
| List manufacturers   | `GET /api/manufacturers`                 | `[{ manufacturer_id, name }]` |
| List device types    | `GET /api/device-types`                  | `[{ device_type_id, name }]`  |
| Create either record | `POST` to its collection with `{ name }` | `201` acknowledgement         |

The frontend maps resource-specific IDs to internal string IDs and displays names.
Successful creation refreshes the corresponding list. A rejected save retains the
draft; an uncertain outcome requires reviewing the collection before another save.
The backend currently returns `500` for some constraint violations, so the frontend
does not guess that a server error means a duplicate name. A failed list refresh
remains separate from a confirmed save.

Run the backend from a **separate checkout of `develop`** on port 3000 using the
backend team's database setup/configuration. Run this branch's frontend with
`npm run dev -w frontend`; Vite forwards `/api` to `http://localhost:3000`.
This feature branch does not add or modify backend files. Its older bundled backend
snapshot does not contain the catalog endpoints, so running that snapshot will
return 404 for these requests.

No backend migration from this feature branch is required or supported. Item
form dropdown wiring remains a separate ticket. The `/screens.html` examples use
isolated preview callbacks and make no API requests.

### Live backend search

The search API functions and query options live in `src/features/inventory/api/`.
`useInventoryItems` observes validated records and derives display models outside
the cache. `useInventorySearch` owns Router criteria and the committed request key;
it retains the existing submission-only behavior for the explicit demo.

| UI mode        | GET `/api/items` parameter |
| -------------- | -------------------------- |
| All properties | `search`                   |
| Name           | `searchByName`             |
| Nickname       | `searchByNickname`         |
| Barcode        | `searchByBarcode`          |
| Serial number  | `searchBySerialNumber`     |

- Typing and mode changes replace URL state and debounce the request for 300 ms.
  Enter/Search commits immediately and cancels the pending timer. Back/Forward
  restores the saved criteria immediately. Inputs remain usable while loading.
- Each request builds fresh `URLSearchParams` with one search parameter. Query
  edges are trimmed; leading zeros and special characters remain text. Blank
  queries omit parameters and observe `['items', 'list']`. Nonempty queries use
  `['items', 'search', mode, trimmedQuery]`.
- Query functions read their immutable keys and pass TanStack's AbortSignal to
  Axios. Obsolete reads cannot overwrite the active search. No previous-key
  placeholder data or client text matching is applied to backend results.
- Warehouse/shelf filtering and sorting run on server matches. Filter options
  and global totals use a separate complete inventory snapshot, sharing the list
  cache with empty search. A failed snapshot leaves totals unavailable while a
  successful search remains usable. Each affected resource has its own Retry.
- Pending input, initial loading/error, successful no-results, and failed
  same-key refreshes are distinct. Refreshes retain same-key records; failures
  display the last successful timestamp. Reads have no automatic retries or
  persisted cache. No error substitutes demo records or an empty success.

The frontend tests cover HTTP parameter mapping/encoding, Zod response rejection,
debounce/Enter/history, cancellation and late responses, cached empty-search
reuse, local filters, independent failures, and stale refresh recovery. Run
`npm test -w frontend`, `npm run build -w frontend`, and frontend ESLint checks.
HTTP tests use an Axios adapter; populated real-service acceptance still requires
a running backend/database.

Backend behavior is unchanged. Its matching rules remain authoritative, and the
existing nested numeric ID/quantity precision limitation still applies. The
design's server/reverse-proxy `Cache-Control: no-store` setting is a deployment
follow-up; this frontend change neither sets server headers nor adds cache-busting
query parameters.
