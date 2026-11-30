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
npm run dev
```

Open http://localhost:5173 to use the live inventory. The app opens at
`/items` and reads items and warehouses through the backend API. Configure the
backend database and set `PORT=3001` in its development environment to match
the frontend’s Vite proxy. See the [backend setup](backend/README.md).

```sh
npm test -w frontend
npm run typecheck -w frontend
npm run build -w frontend
```

See the [frontend README](frontend/README.md) for the live routes and development workflow.
