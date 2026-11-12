# Backend

Node.js + Express API, written in TypeScript.

## Getting started

Run commands from the repository root. Install/start PostgreSQL first. For a new,
empty local development database:

```sh
npm install
createdb -h localhost -U postgres bitpoint
psql -h localhost -U postgres -d bitpoint -f backend/src/database/sql/table_creation.sql
cp backend/.env.example backend/.env
mkdir -p /tmp/bitpoint-images
```

Edit `backend/.env`: set `DB_USER` and `DB_PASSWORD` to your PostgreSQL credentials,
and change host/port/database if needed. `IMAGES_FOLDER_PATH` is required at startup,
including for warehouse endpoints; the example uses a temporary development folder.
Use a permanent image directory when image persistence is needed. Keep `.env` local.

```sh
npm run dev -w backend
```

Check `http://localhost:3000/api/health` and
`http://localhost:3000/api/warehouses`. A newly initialized database returns `[]`
for warehouses. Optional sample records can be loaded into that new database with
`psql -h localhost -U postgres -d bitpoint -f backend/src/database/sql/test_data.sql`.
Do not initialize existing populated databases with these setup scripts.

`npm run dev` from the root starts both frontend and backend. For production,
`npm run build -w backend` compiles to `dist/`, then `npm start` runs the backend.

## Structure

```
tsconfig.json        # TypeScript compiler settings
src/
  server.ts          # entry point, starts the HTTP server
  app.ts             # Express app: middleware and route registration
  routes/            # one file per resource (e.g. health.ts, items.ts)
```

## Endpoints

| Method | Path                  | Description                                |
| ------ | --------------------- | ------------------------------------------ |
| GET    | `/api/health`         | Health check                               |
| GET    | `/api/warehouses`     | Warehouse list with textual IDs/counts     |
| GET    | `/api/warehouses/:id` | Warehouse detail                           |
| POST   | `/api/warehouses`     | Create using required name/location        |
| PATCH  | `/api/warehouses/:id` | Update changed name/location fields        |
| DELETE | `/api/warehouses/:id` | Delete; referenced warehouses are rejected |

## Tests

Run tests with the command in `backend` directory:

```sh
npm run test
```

This runs the database reset script `reset_test_db.ts` before each test run so the database state is always the same before each test run and then executes the unit tests in `test` directory.

If only the database reset is required, run only the command below. The reset will drop the data from the tables, restarts the identity sequence and inserts the data from `test_data.sql` into the tables.

```sh
npm run test:reset
```

### Manufacturer and device-type catalogs

After creating the existing item tables, run this additive migration once (safe to
rerun). It uses `backend/.env`, preserves item records and copies existing nonblank
manufacturer/device-type text into the new catalogs:

```sh
npm run db:migrate:references -w backend
```

The fresh database schema also includes these tables. Restart the backend to load
the new routes. Both catalogs are independent lists with a required trimmed name;
name uniqueness is case-insensitive. Existing item text fields remain unchanged.

- `GET /api/manufacturers` and `GET /api/device-types`: `200`, `[{ id: string, name: string }]`.
- `POST` to either collection with `{ "name": "Example" }`: `201`, `{ id: string, name: string }`.
- Invalid/blank names return `400`; duplicate names return `409`.

In the live frontend use **Manage manufacturers and device types** or open
`/reference-data`. The item-form dropdown ticket can reuse these GET endpoints;
no item foreign-key or dropdown migration is included here.

The isolated route tests use mocked database queries and do not reset a database:
`npx vitest run backend/src/test/unit/referenceData.test.ts` (from the repository root).
