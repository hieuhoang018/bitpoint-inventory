# S3-05: results, no-results, and search feedback

Branch: `feature/inventory-search-feedback`, based on `frontend-phase-1`.
This branch implements the presentation portion of S3-05, following design
sections 8.1, 8.6, and 12.1. It is independent of the S3-03 selector branch.

## Delivered behavior

- The inventory results header shows distinct item records and matching location
  records separately. The page summary uses `allItems` for the global item count.
- Result rows show the relevant locations passed by the selector. When the full
  item has additional locations, a separately named link opens complete details.
  The provider's complete item records are never overwritten by projected rows.
- Successful search/filter emptiness shows **No matching items**, exact criteria,
  zero result counts, and an explicit reset. Filter-only emptiness explains that
  records may exist outside the selected location.
- A globally empty collection shows **No items yet** and available create actions.
  With zero warehouses, it explains the warehouse prerequisite.
- Search input/mode, active criteria and sort controls remain mounted during
  loading and initial errors. Those states hide old rows and unavailable result
  counts. An independently available full collection still supplies global counts.
- Stale failures retain rows with explicitly **Previously loaded** counts and the
  shared error/timestamp/Retry panel. A stale empty snapshot does not claim a
  successful no-match result. Missing warehouse metadata keeps ID-based locations.
- Result count announcements are polite and delayed by 300 ms to coalesce rapid
  changes. This delays announcements only; it does not delay local result rendering
  or simulate a request. Timers and keyboard listeners are cleaned up on unmount.
- Typing never moves focus. Reset actions return focus to the supplied search
  input. `/` focuses search only outside editable controls and open dialogs, and
  does not capture modified or composing keyboard input.
- Parent-owned sort and clear/reset callbacks support independent search/filter
  clearing. A dedicated warehouse context uses **Clear search and shelf filters**;
  its separate Browse all items link is supplied only when usable.

## Integration contract

`InventoryPage` remains compatible with its existing callers. It delegates its
results section to exported `InventoryResults`; both accept:

- `items`: readonly distinct visible items whose `locations` contain the relevant
  records only. Compute these from current state with the search/location selectors.
- `allItems`: the complete current inventory. Supply this when results are filtered
  to keep global counts, global-empty detection, and other-location links accurate.
- `warehouses`, `status`, `getItemHref`, and `onOpenItem`: the existing presentation
  and routing inputs. No fake request lifecycle or data controller was introduced.
- `emptyActions`: optional usable create/prerequisite actions. On `InventoryPage`,
  this defaults to the page-header actions.
- `search`: an `InventorySearchPresentation` with query text, mode label, exact
  filter labels/values, controlled sort, search-input ID, search-controls slot,
  and sort/reset/clear callbacks. Optional `warehouseScope` controls scoped wording;
  `browseAllItemsHref` supplies the explicit exit from that scope.

S3-02 owns the actual URL/search controller and SearchControl. Pass that control
through `search.controls` and its stable input ID through `search.searchInputId`.
Use a text/search input so keyboard scanners retain leading zeroes and Enter
commits through the controller. Do not convert barcodes to numbers.

S3-04 owns local matching, projection, counts and sorting composition; S3-06 owns
cascading filter controls and resets. The parent reset callback must preserve the
view/sort preference and any fixed warehouse route, while clearing the criteria
appropriate to that action. The result screen calls the callback and restores
focus; it never maintains a second mutable result array or owns router history.
When wiring URL changes, ensure query-only navigation does not trigger page-level
heading focus while the user is typing.

The ordinary `/items` route now uses the extracted result renderer and displays
item/location counts. Search controls and no-results cases can be reviewed in the
development preview while their controller/selector tickets are integrated.
No filtering/search implementation was copied from another ticket into this branch.

## Review and verification

```sh
npm run dev -w frontend
```

Open `/screens.html`, choose **Search results and feedback**, and select ready,
no-results, filters-only, warehouse, empty, loading, error, partial, stale, or
stale-empty. These are explicit presentation examples: fixture results are supplied
by the selected case. Input/Enter/sort/reset/Retry demonstrate callbacks and focus;
they are not an alternative local matching service or HTTP simulation.

Verified on 28 October 2026:

- 31 TypeScript regression tests and 19 SSR checks passed, including six new
  results-state regressions. The direct Node test run used
  `node --import tsx --test --test-isolation=none tests/*.test.ts` from `frontend/`
  to confirm every named TypeScript test on the local Node 26 runtime.
- Frontend typecheck/build, repository lint, formatting for changed files, and
  `git diff --check` passed.
- 44 system-Chromium browser assertions passed: relevant locations/full-detail
  links, controlled sorting, leading-zero scanner-style text and Enter, shortcut
  guards, debounced announcements, reset focus, retained sort/warehouse scope,
  every preview state, Retry retaining input, and the normal inventory route.
- Long criteria caused no page overflow at 320, 768, and 1280 px. Browser contexts
  reported no uncaught runtime errors. Desktop and narrow screenshots were inspected.

Screenshots:

- [Results, desktop](screenshots/search-results-1280.png)
- [Results, narrow](screenshots/search-results-320.png)
- [No results, desktop](screenshots/search-no-results-1280.png)
- [No results, narrow](screenshots/search-no-results-320.png)

Manual screen-reader and native 200% browser zoom acceptance remain pending.
The end-to-end real URL/local-search journey requires S3-02/S3-04/S3-06 integration;
HTTP search, persistence, request cancellation, and live service errors remain later
integration work. Image grid presentation belongs to the subsequent grid ticket.
