# Backend

Node.js + Express API, written in TypeScript.

## Getting started

```sh
npm install
npm run dev
```

For production: `npm run build` compiles to `dist/`, then `npm start` runs it.

## Structure

```
tsconfig.json        # TypeScript compiler settings
src/
  server.ts          # entry point, starts the HTTP server
  app.ts             # Express app: middleware and route registration
  routes/            # one file per resource (e.g. health.ts, items.ts)
```

## Endpoints

| Method | Path          | Description  |
| ------ | ------------- | ------------ |
| GET    | `/api/health` | Health check |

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
