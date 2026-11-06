# S3-03: location predicates, filter options, and sorting

Branch: `feature/location-filter-selectors`, based on `frontend-phase-1`.
This ticket implements the pure selector foundation in the supplied frontend
plan, with design sections 4.4, 4.5, and 6.2 as the behavior contract.

## Public helpers

Import the helpers and their types from `@/features/inventory`:

| Helper                    | Input                                                             | Output                                                                     |
| ------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `selectMatchingLocations` | Complete location array, `LocationFilters`                        | Original location records satisfying every active filter                   |
| `buildFilterOptions`      | Full item snapshot, current warehouse metadata, `LocationFilters` | Options for warehouse/row/bay/position, with exact values and availability |
| `sortInventoryItems`      | Readonly items, optional `name-asc` / `name-desc`                 | Sorted copy retaining original item records                                |

`InventoryQuery` extends the feature's `LocationFilters`, and its existing
`InventorySort` export remains compatible. Pass parsed query state directly;
these helpers neither parse URLs nor read React state.

## Selection and option rules

- Null disables a filter. Other strings, including whitespace and empty text,
  match exactly. There is no trimming, case folding, padding, or numeric coercion.
- Warehouse, row, bay, and position must all match **one location record**.
  Selecting warehouse 1 and row B cannot match a row B recorded only in warehouse 2.
- The returned locations retain keys, decimal quantities, nulls, and zero values.
  The complete item/detail record is never changed.
- Warehouse options include all metadata records (including empty warehouses),
  unresolved IDs referenced by items, and an unknown selected ID. Names come from
  current metadata; missing names display `Warehouse ID <id>` and
  `unavailable: true`.
- Row options use the selected warehouse only; bays use warehouse + row;
  positions use warehouse + row + bay. A child's current selection never removes
  its alternatives. With no parent selection, options span that parent level.
- Shelf options deduplicate by exact text. Unknown selected labels stay visible
  with `unavailable: true`, even after edits/deletions; their descendants do not
  widen to other scopes. UI controls can use the flag for unavailable messaging.
- Always supply the **full current item snapshot** to `buildFilterOptions`.
  Supply search results separately to the result selector so a text query with
  zero matches does not remove filter choices. No derived result is cached here.

Ordering uses an English `Intl.Collator` with numeric comparison and an exact-text
tie breaker, so `03` and `3` remain distinct with deterministic ordering. Items
sort by name in the chosen direction, then ID ascending for equal names. Large
IDs are compared as text without losing precision. Complete ties preserve input
order; input arrays and records are not mutated.

## Integration handoff

S3-04 owns composition with local text matching, distinct-item/location counts,
and current demo state. Keep all items, including locationless ones, when every
location filter is null; otherwise include an item only when its matching
location array is nonempty. Render those relevant locations in results and keep
the original item for full details. Pass a dedicated warehouse route's ID as the
effective `warehouseId` before selecting records or building options.

S3-06 owns the actual cascading controls, child resets, unknown-filter labels,
and scope-preserving clear actions. S3-02/S3-05 own the URL/search controls and
result presentation. This foundation adds no screen controls, HTTP requests,
dependencies, or persistence.

## Regression fixtures and checks

`frontend/tests/fixtures/location-filter-fixtures.ts` extends the maintained demo
fixtures for tests only, leaving normal demo counts unchanged. Frozen snapshots
cover crossed warehouses/rows/bays/positions, `03` versus `3`, case, whitespace,
special characters, shared slots, locationless items, unknown/large IDs, empty
warehouses, and null/zero/fractional quantities.

From the repository root:

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
```

To see each focused selector assertion individually, run from `frontend/`:

```sh
node --import tsx tests/location-filters.test.ts
```

Verified on 27 October 2026: all 11 new selector tests passed, along with 42
TypeScript tests in total and 13 SSR checks. Frontend typecheck/build, repository
lint, changed-file formatting, and whitespace checks passed. On the local Node
26 runtime, the workspace test command reported TypeScript files as individual
tests; running `node --import tsx --test --test-isolation=none tests/*.test.ts`
from `frontend/` also verified all 42 named assertions directly.

Browser checks belong to the subsequent controls/results tickets; no visible UI
changes are included here. Live backend matching and transport remain later work.
