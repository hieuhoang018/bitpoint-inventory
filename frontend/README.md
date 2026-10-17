# Frontend

React app written in TypeScript, built with Vite.

## Getting started

```sh
npm install
npm run dev -w frontend
```

Run these commands from the repository root. The current demo is frontend-only;
the backend can stay stopped. `/` redirects to `/items`, and the sidebar links
to `/items` and `/warehouses` with working Back/Forward and direct loads.
The demo label is visible on both pages and fallbacks. Data lives above the route
switch and resets to the fixtures on reload; no inventory is persisted locally.

Vite retains its `/api` proxy to `http://localhost:3000` for future integration.
The current app sends no API requests.

## Structure

```
index.html       # HTML entry
src/
  main.tsx       # mounts React into #root
  App.tsx        # root component
  index.css      # global styles
  app/           # route parser, collection History hook, query/overlay contracts
  demo/          # typed display fixtures and isolated presentation previews
  features/      # inventory and warehouse page components
  shared/model/  # shared DTO, display, error, and resource-state types
  shared/styles/ # design tokens and baseline styles
  shared/ui/     # shell, implemented status panels, field/dialog interfaces
  shared/utils/  # warehouse lookups/counts and quantity formatting
tests/           # focused Node/SSR checks using workspace tooling
fixtures/api/    # synthetic API contract proposals (backend review pending)
public/          # static files served as-is
```

## Shared data contracts (S1-01)

Import types from `src/shared/model`. Read DTOs describe the API boundary;
display models use text IDs/coordinates/decimals and normalized nullable fields.
These are compile-time contracts; live HTTP decoding and request handling remain
scheduled for Sprint 5 under the revised 13 October frontend plan.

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

The two demo pages reuse the BitPoint shell, design tokens, semantic landmarks,
skip link, breadcrumbs, and compact navigation. Unfinished shelf/detail/form
destinations stay out of the menus. Invalid IDs, unmatched paths, and declared
but unfinished routes have local fallback pages; no invalid API call is made.

See [S1-02 UI foundation](../docs/frontend/S1-02-ui-foundation.md) for component
conventions, route ownership and typed field/status/dialog contracts. Route
declarations are parsed by `app/parseRoute.ts`; `app/useNavigation.ts` handles
collection push/replace/popstate notifications and cleanup. Query filters,
route-backed dialogs, dirty forms, and their full controllers remain later work.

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

The normal build is now the labeled demo and deliberately includes its typed
fixtures. Production/API separation remains a Sprint 5 integration task.
See the [part 2 handoff and evidence](../docs/frontend/S1-06-screens-part-2.md) and
[original part 1 handoff](../docs/frontend/S1-06-screens-part-1.md).
