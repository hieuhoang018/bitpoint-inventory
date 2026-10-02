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
