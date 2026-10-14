# Frontend

React app written in TypeScript, built with Vite.

## Getting started

```sh
npm install
npm run dev 
```

During development, requests to `/api/*` are proxied to the backend at
`http://localhost:3000` (see `vite.config.ts`), so start the backend too.

## Structure

```
index.html       # HTML entry
src/
  main.tsx       # mounts React into #root
  App.tsx        # root component
  index.css      # global styles
  app/           # route declarations and navigation/query contracts
  demo/          # typed display fixtures and isolated screen preview
  features/      # inventory and warehouse page components
  shared/model/  # shared DTO, display, error, and resource-state types
  shared/styles/ # design tokens and baseline styles
  shared/ui/     # presentational shell and field/status/dialog interfaces
fixtures/api/    # synthetic API contract proposals (backend review pending)
public/          # static files served as-is
```

## Shared data contracts (S1-01)

Import types from `src/shared/model`. Read DTOs describe the API boundary;
display models use text IDs/coordinates/decimals and normalized nullable fields.
These are compile-time contracts; runtime validation and request handling are
scheduled for S1-04.

See the [contract handoff](../docs/frontend/S1-01-contracts.md) for state invariants,
open API questions, and the [fixture proposal](fixtures/api/README.md). Backend
fixture agreement and real-service integration are still pending.

From the repository root, validate frontend changes with:

```sh
npm run typecheck -w frontend
npm run build -w frontend
```

## UI foundation (S1-02)

The health-check screen now uses the BitPoint shell, design tokens and responsive
layout. The shell provides semantic landmarks, a skip link, breadcrumb/header
slots and a compact navigation disclosure. Inventory links remain hidden until
their views are usable.

See [S1-02 UI foundation](../docs/frontend/S1-02-ui-foundation.md) for component
conventions, route ownership and typed field/status/dialog contracts. Route
declarations do not yet parse URLs; History handling and interactive field/dialog
implementations are assigned to S1-05.

## Inventory and warehouse screens (S1-06, part 1)

Run the frontend dev server and open `/screens.html` to review the populated
inventory and warehouse pages without a backend. The normal app entry still
renders the health check; application routing and status screens are the second
half of this work. See the [part 1 handoff](../docs/frontend/S1-06-screens-part-1.md)
for component props, fixture coverage, checks, and remaining work.
