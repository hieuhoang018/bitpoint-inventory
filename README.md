# Inventory Management Software

| Folder      | Contents                       |
| ----------- | ------------------------------ |
| `frontend/` | React + TypeScript app (Vite)  |
| `backend/`  | Node.js + Express + TypeScript |
| `docs/`     | Project documentation          |

## Requirements

- Node.js 22 or newer

## Getting started

```sh
npm install   # installs dependencies for both frontend and backend
npm run dev -w frontend
```

Open http://localhost:5173. The current Sprint 1 demo runs without the backend:
`/` redirects to `/items`, and `/warehouses` shows the warehouse collection.
The pages share typed in-memory demo data. Reloading restores the fixtures;
inventory is not saved in browser storage or sent to an API.

Use `/screens.html` on the development server to review populated, empty,
loading, error/Retry, partial-data, and stale-data presentations.

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
```

For backend development, `npm run dev -w backend` starts the API on port 3000;
`npm run dev` starts both workspaces together. Live inventory integration remains
later work. See the [frontend README](frontend/README.md) and the
[Sprint 1 handoff](docs/frontend/S1-06-screens-part-2.md).
