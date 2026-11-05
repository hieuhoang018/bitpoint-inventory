# S3-06: cascading location filters

Implemented against frontend_dev_plan.md (17 October 2026) and
frontend-design.md 1.1, sections 4.4–4.5, 6.2–6.3, 8.1, 8.5–8.7.

## Behavior and ownership

- InventoryPageContainer composes the existing local search, same-location
  projection, stable sorting, counts and complete-record detail links.
- LocationFilters owns the labeled warehouse/row controls and expandable
  bay/position controls. Options always use the full current item snapshot
  within selected ancestors, independently of search results.
- Changing warehouse clears row/bay/position; changing row clears bay/position;
  changing bay clears position. Explicit changes push router history and
  Back/Forward restores them. Normalization replaces history.
- Query parsing is shared with the existing routing utilities. Shelf values
  remain exact, including leading zeros, spaces, empty text and special characters.
  Missing parameters alone disable filters. Parentless shelf filters remain valid.
- Unknown selected labels and unresolved warehouse references remain visible.
  Shelf options mark unavailable values; warehouses distinguish unavailable names
  from missing location data. Unknown filters never silently widen the results.
  Empty and edge-whitespace labels are quoted for visibility without changing values.
- Clear filters on /items retains search text, mode, view, sorting and unrelated
  query parameters. Clear search and filters also clears text/mode.
- /warehouses/:warehouseId now composes a minimal scoped inventory view with
  name, ID, physical location, Browse all items and contextual Add item. Its
  route fixes warehouse scope and removes contradictory warehouse query parameters.
  Its Clear search and shelf filters action retains the route, view and sorting.
  Missing warehouse metadata displays Warehouse not found.
- Warehouse collection links reach the scoped view. Item detail/form origins
  retain warehouse routes, criteria, scroll and initiating focus. Details read
  the complete item from demo state and display All storage locations.
- Query-only navigation preserves control focus and scroll. Reset actions focus
  search; returning after an edit hides a newly nonmatching item and falls back
  to the page heading when the original link has disappeared.

SearchControl now accepts a slot for feature-owned location controls. No new
package, backend endpoint, request simulation or persistent inventory store was added.
Text search retains the existing Enter/Search commit interaction.
The grid renderer and stored view preference remain Sprint 4 work; the view query
parameter is preserved now. Full warehouse management/count/status composition
remains S4-03/S4-06. HTTP search and persistence remain Sprint 5 work.

## Verification — 5 November 2026

Automated checks:

113 tests passed (58 Node, 35 Vitest, 20 development/SSR); frontend typecheck/build,
repository lint, changed-file formatting and git diff whitespace checks passed.
Vite still reports the existing dependency annotation and chunk-size warnings.

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
npm run lint
```

| Assertion                                                                                             | UI/demo result                                                                                            | HTTP/live result |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------- |
| T01/T02: one item per result, same-location predicates, complete detail locations                     | Passed: selector, connected component and App/router tests                                                | Not started      |
| T07: 03/3, text, whitespace and empty labels stay distinct                                            | Passed: selector, URL and connected-control tests                                                         | Not started      |
| Matching-location counts and unfiltered totals                                                        | Passed: existing selectors and SSR checks                                                                 | Not started      |
| T35/T38: cascading resets, unknown filters, fixed scope, unrelated params, view/sort and Back/Forward | Passed: real MemoryRouter hooks and App/router interaction tests                                          | Not started      |
| Local edits/deletes recompute results and retain missing selected options                             | Passed: connected snapshot tests; local edit/save/return journey                                          | Not started      |
| Contextual Add item and complete detail return to scoped origin                                       | Passed: App/router interaction tests                                                                      | Not started      |
| T42: populated, filtered-empty, globally-empty and unavailable presentation                           | Passed: SSR and connected component checks                                                                | Not started      |
| Native browser focus/Escape, visual layout at 320/768/1280 px, zoom and screen reader                 | Blocked/pending: in-app browser timed out reaching local Vite; Computer Use was not approved to use Brave | Not started      |

The jsdom route tests shim native dialog open/close; they verify application
navigation and requested focus targets, not the browser's native focus trap.
No new visual screenshots or manual browser acceptance are claimed.

### Development startup repair

A follow-up check reproduced HTTP 500 responses for the browser entry and
React modules: `Missing field moduleType` from the React refresh wrapper.
The installed tree had frontend Vite 7.3.7 alongside Vite 8.3.6 resolved by
the hoisted React plugin and Vitest. Production builds and SSR bypassed the
failing development-only wrapper.

The frontend now pins Vite 7.3.7, and a root npm override keeps all workspace
consumers on that version. Dependencies were restored to the lockfile and
`npm ls vite` confirms a single deduplicated version. The screen test suite
now exercises browser transforms with Fast Refresh enabled; this regression
failed before the repair and passes after it. All 113 frontend tests pass.

The restarted development server was verified in the in-app browser at
`http://127.0.0.1:5173/items`: inventory records and filter controls render.
This verifies startup; the full native keyboard, responsive-layout and
screen-reader acceptance checklist below remains pending.

## Manual acceptance when browser access is available

Start `npm run dev -w frontend`, then:

1. Open `/items?warehouseId=1&shelfRow=A&shelfBay=03&shelfLocation=02`.
   Expect Cable reel and Cordless Drill once each, with one matching location
   each. Open drill details and confirm all three locations; close/Escape should
   restore the original link and criteria.
2. Choose bay 3. Position clears; the drill remains with its tracked zero quantity.
   Change row/warehouse and confirm all descendants clear. Check Back/Forward.
3. Search for a nonmatching barcode and confirm the location options remain.
   Clear search, clear filters and reset together; check the different reset rules.
4. Open `/items?warehouseId=404&shelfRow=missing`, then
   `/items?warehouseId=999`. The first keeps unavailable selections with no
   results; the second finds Fasteners despite unavailable warehouse metadata.
5. Open `/warehouses/1?warehouseId=2&shelfRow=B&sort=name-desc&view=grid`.
   Scope stays warehouse 1. Reset restores its inventory and retains preferences.
   Open Add item and verify warehouse 1 is preselected. Cancel returns to scope.
6. Repeat keyboard navigation and long-label cases at 320, 768 and 1280 px.
   Check expandable controls, focus rings, no horizontal page overflow,
   200% zoom, and polite result announcements.
