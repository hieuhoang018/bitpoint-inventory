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
npm run dev   # starts backend (port 3000) and frontend (port 5173) together
```

Then open http://localhost:5173. The page shows the backend health status,
which confirms the two halves are connected.

You can also run each part on its own with `npm run dev -w backend` or
`npm run dev -w frontend`. See the README in each folder for details.
