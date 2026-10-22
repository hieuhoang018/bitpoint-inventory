# S1-06: inventory and warehouse screens, part 2

Implemented and locally verified 16 October 2026 on
`feature/inventory-warehouse-screens`. This completes the implementation and
available automated/browser checks for steps 6–9 of the agreed screen task.
Peer review/merge and the manual checks listed below are not claimed complete.

## Run and review

From the repository root:

```sh
npm install
npm run dev -w frontend
```

Open `http://localhost:5173` (or the port Vite reports). `/` replaces itself with
`/items`; `/warehouses` is directly accessible and reloadable. Both pages work
with the backend stopped. A root-owned React state snapshot stays mounted above
the route switch, and the demo notice is always visible. Reloading restores the
fixtures. No local persistence, inventory API calls, or mutation workflow is implied.

Open `/screens.html` for explicit development presentations: ready, empty,
loading, error, partial, and stale for each page. Retry switches back to ready
synchronously. There are no fake HTTP endpoints, delays, or request controllers.
Vite's normal build includes the labeled demo fixtures, but not these preview controls.

## Implementation and teammate handoff

- Inventory and warehouse pages now accept optional `status: StatusPanelProps`,
  using the existing shared union and the implemented `StatusPanel` renderer.
  Initial errors/loading suppress old records and false totals. Successful empty
  results have distinct messages. Stale errors preserve supplied records and a
  last-loaded timestamp; stale empty snapshots do not claim a current empty result.
- `InventoryPage.warehouses` is now optional. Omit it for unavailable metadata:
  all locations remain readable by ID, the warehouse count says Unavailable, and
  an explanatory banner is shown. An actual empty array still means zero warehouses.
- `WarehousesPage.items` remains optional. Without the complete inventory it
  retains warehouse metadata/reported counts and explains why derived counts
  are unavailable. Reported and derived counts remain separate when both exist.
- Narrow inventory uses stacked records from the same table DOM. Header/cell
  roles, all locations, exact coordinates, decimal quantities, and barcodes survive
  the layout change. Warehouse cards use three/two/one columns as width permits.
- `parseRoute` covers the declared routes, validates integer IDs as text, and
  handles invalid and unmatched paths locally. Only the collection views are
  enabled. Declared detail/form/shelf URLs explain that the page is not available.
- `useNavigation` subscribes to History changes through React's
  `useSyncExternalStore`, cleans up subscriptions, notifies push/replace changes,
  and normalizes root/trailing-slash URLs with replace. The sidebar uses native
  hrefs and preserves modified clicks. Page changes update the title and heading
  focus; the compact menu closes safely on navigation or Escape.
- Muted text changed to `#5f6c82` because the old token failed contrast on the
  workspace and count badges. Status variants override the base panel surface
  regardless of CSS import order. No new dependency was added.

D1 can replace the root demo snapshot/fixtures with maintained demo state without
changing page presentation. D2 can reuse the status renderer and collection
navigation while adding later dialog/query/form behavior. Shared field/dialog
implementations and the rest of the application remain outside this screen task.

## Verification record

Environment: Node 26.10.0, npm 12.2.0, Vite 7.3.6, system Chromium 153.0.8010.52
launched headlessly through the already installed Playwright runtime.

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
git diff --check
```

All 15 Node tests passed: four fixture/selector tests, four route-parser tests,
and seven SSR screen-state tests. Typecheck/build and whitespace checks passed.

| Check                  | Result and evidence                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inventory fidelity     | Four distinct items and all seven locations; exact `03`/`3`, large IDs, leading-zero barcodes, null/zero/fractional/negative quantities and missing references retained                     |
| Presentation states    | All six examples on both pages passed browser checks; four error/stale Retry clicks restored ready content                                                                                  |
| Read/error semantics   | SSR regressions cover initial unavailable data, successful empty, partial data, stale snapshots and failed refreshes of empty snapshots                                                     |
| Routing                | Root replace, direct/reloaded warehouse path, trailing slash, Back/Forward, active links, native Control-click, invalid/unknown/unfinished fallbacks, and preserved SPA state marker passed |
| Mobile and long values | No horizontal page overflow at 320/640/768/1280 px; 400+ character names/barcodes/location labels wrap at 320/768/1280 px                                                                   |
| Keyboard/semantics     | Menu Enter/Escape, new/same-page navigation, heading focus, skip link focus, one h1/main, and mobile table's three column/four row headers passed                                           |
| Zoom/reduced motion    | CSS zoom 200% and 640 px reflow passed; skeletons have no animation or transition under reduced motion                                                                                      |
| Contrast               | Browser text scan at 320/1280 px found minimum 4.52:1 on populated pages; error text is 6.03:1 on its corrected pale background                                                             |
| Runtime                | Final contexts had no console errors or failed HTTP resources and made no API requests; only frontend server was used                                                                       |
| Visual inspection      | Desktop/narrow populated screens and representative error/partial screenshots below were inspected                                                                                          |

Browser regression scripts were temporary local QA tooling, not an added runtime
or test dependency. Permanent Node tests are available through `npm test`.
To repeat browser checks, visit the two routes and each `/screens.html` example
at the listed widths, activate Retry, navigate Back/Forward and with modifiers,
then check keyboard focus, text wrapping, and the browser console/network panel.

## Screenshots

- [Inventory, 1280 px](screenshots/inventory-1280.png)
- [Inventory, 320 px](screenshots/inventory-320.png)
- [Warehouses, 1280 px](screenshots/warehouses-1280.png)
- [Warehouses, 320 px](screenshots/warehouses-320.png)
- [Inventory error preview](screenshots/inventory-error.png)
- [Warehouse partial-data preview](screenshots/warehouses-partial.png)

## Review and remaining limits

The implementation is ready for teammate review. [Prepared PR text](S1-06-pr.md)
describes the complete screen branch. The branch started from `frontend-phase-0`;
target that frontend integration branch to keep the screen diff focused, or
retarget to `develop` once the team has integrated the existing frontend foundation.

Publishing/opening the PR could not be completed here: command-line Git has no
GitHub credentials, and the installed GitHub connector reports no connected
accounts and cannot access this repository. No PR, peer approval, or merge is
claimed. Push the completed branch from an authenticated client, then use the
prepared description. The project Definition of Done still requires team review/merge.

Native browser zoom and manual assistive-technology testing remain unverified;
CSS zoom/reflow and accessibility-tree checks do not replace them. Vite rejects
malformed URI requests before the SPA loads; malformed-ID parsing itself is
unit-tested. Deployment must retain browser-route fallback separately from API
and image responses when live integration is implemented.

Search/filter/sort behavior, photographs/grid, item/warehouse forms and detail
flows, shelves, HTTP controllers, durable saves, and production deployment remain
later work under the revised frontend plan. This is a tested Sprint 1 demo,
not live-backend or release acceptance.
