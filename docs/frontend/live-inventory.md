# Live inventory integration

`/items` displays backend inventory through the existing item collection transport.
Warehouse metadata uses the same TanStack Query cache as warehouse cards/forms.
The demo entry stays local and independent of live requests.

## Behavior and ownership

- `LiveApp` keeps independent `GET /api/items` and `GET /api/warehouses` resources
  mounted across navigation. No demo records are substituted on failure.
- `features/inventory/api/inventoryRead.ts` validates item responses and maps them
  into `ItemView[]`. Shared warehouse API functions validate warehouse records;
  query selectors map them into `WarehouseView[]`. One malformed record fails its
  resource, with a safe message and Retry; raw backend errors are never displayed.
- `LiveInventoryPage` supplies those models to `InventoryPageContainer`, reusing
  the table, stacked mobile records, URL search state, cascading location filters,
  name sorting, counts, and distinct empty/no-results feedback.
- Each item appears once. Its matching locations retain coordinates and their own
  quantities. Locationless items remain visible in unfiltered inventory. Missing
  warehouse metadata does not discard locations: locations remain visible with “Warehouse name unavailable”.
- Search, filters and sorting run on the complete loaded snapshot. They do not
  issue backend search requests. Existing query parameters and Back/Forward work.
- Refresh inventory explicitly rereads items. Warehouse lookup failures have their
  own Retry without refetching items. Loading/error totals are unavailable rather
  than an invented zero. Successful empty data shows zero and No items yet.
- Item refresh keeps its existing loading/error policy. Warehouse Query refreshes
  retain the last successful snapshot and timestamp, labeling a failed refresh.
- Live item create/edit/delete, item details, and image presentation are separate
  tickets. This collection does not enable unusable item detail/write actions.
  Warehouse routes now use the shared Axios/Query integration.

## Read compatibility

The decoder follows the current backend SQL rather than assuming form payloads
match read responses:

- Item and warehouse IDs may be positive canonical BIGINT text, or safe positive
  integer numbers. Text IDs never pass through Number. Unsafe numeric IDs fail
  validation because their original identity cannot be recovered.
- PostgreSQL `json_agg` returns null for empty nickname/location/image collections.
  Null nickname/location aggregates become empty arrays; missing required arrays
  and invalid members fail validation. Omitted nullable scalar metadata becomes null.
- Prices and quantities accept finite numbers or decimal text. Decimal strings,
  leading-zero barcodes and existing coordinate labels retain their exact text.
  Zero and null quantity remain distinct; negative/fractional quantities are valid.
- Numeric bay/position coordinates must be safe integers and are converted to
  text. Text coordinates remain unchanged, including leading zeros and whitespace.
- Warehouse text counts are validated as safe nonnegative integers and mapped to
  `reportedItemCount`. Reported counts are not substituted for item totals.
- Image filenames can be represented as same-origin API image references in the
  view model; the inventory table retains its existing placeholder presentation.

**Backend limitation:** `json_build_object` currently emits nested warehouse IDs
and quantities as JSON numbers. Large IDs may be rounded and decimal precision or
scale may be lost before frontend decoding. The frontend rejects unsafe numeric
IDs and preserves decimal text when supplied; it cannot reconstruct already-lost
digits. A backend follow-up should serialize these fields as text for exact reads.
No database schema or backend behavior changes are included here.

## Verification

Run from the repository root:

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
npm run lint
```

The frontend suite passes 9 Node test files, 81 Vitest tests and 20 SSR/screen
checks. New tests cover backend-shaped nullable collections, exact labels/IDs,
quantity edge cases, malformed records, read recovery, independent resources,
refresh, URL criteria, search, filters, sorting and navigation. Existing demo
regression checks remain passing.

Read-only local-service verification on 2026-11-10 confirmed HTTP 200 for both
collections, with zero items and one warehouse, and the matching live empty-screen
counts through Vite's proxy. No database records were added or changed.

All 25 browser assertions passed with zero runtime errors.
Populated-browser checks use controlled HTTP responses, not database seed data.
They exercise multiple locations, unknown warehouse IDs, locationless records,
leading-zero barcode search, filtering/sorting, Back, no-results, malformed data,
independent retry and failed refresh. Layouts are checked at 320, 768 and 1280 px.
Real populated database acceptance and manual screen-reader testing remain pending.
