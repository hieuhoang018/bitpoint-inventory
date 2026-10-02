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
public/          # static files served as-is
```
