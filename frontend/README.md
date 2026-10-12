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
  shared/model/  # shared DTO, display, error, and resource-state types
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
