# API-07: warehouse list, create, and edit

Branch: `feature/warehouse-api-integration`, from `frontend-phase-2` (`09744a9`).

## Implemented flow

The normal live app renders warehouse cards at `/warehouses` using API-01's
independent raw collection read. A feature adapter validates every record with
Zod and maps it to `WarehouseView`. Invalid resources show error/Retry; there is
no fixture fallback or invented zero count. Item reads do not block warehouse
metadata, and item-derived counts stay explicitly unavailable until their own
record adapters are integrated.

Add and edit use the existing route-backed native modal and origin handling.
Direct `/warehouses/new` and `/warehouses/:id/edit` URLs render with the warehouse
collection behind the modal. Edit always GETs fresh detail before fixing a form
baseline; list rerenders do not reset a dirty draft. Missing/invalid detail IDs
have recovery views and failed detail reads offer Retry.

Requests match `backend/src/routes/warehouses.ts`:

| Request                     | Boundary                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| GET `/api/warehouses`       | Complete array; text or safe numeric IDs/counts; each valid record maps to name/location/reported count |
| GET `/api/warehouses/:id`   | Fresh complete record with the requested ID; cancellation ignores obsolete reads                        |
| POST `/api/warehouses`      | Required trimmed name/location; acknowledge 201 without relying on returned ID/body                     |
| PATCH `/api/warehouses/:id` | Changed name/location only; acknowledge 200 without requiring a returned record                         |

IDs remain canonical positive integer text within PostgreSQL BIGINT range.
Unsafe numeric IDs and counts, missing counts, blank required metadata, and
malformed records are rejected. Reported counts become safe nonnegative numbers;
they are not replaced with derived item counts.

## Save and recovery rules

- The form now accepts synchronous or asynchronous save callbacks. Demo callbacks
  remain local and display their reset notice; live forms display server wording.
- Pending saves disable repeated writes, fields and ordinary dismissal. Back/link
  navigation cannot offer Discard while a write is unresolved; it can return the
  user to the form. Conditional beforeunload protection covers document exits.
- Cancel/discard before saving retains the original draft until explicitly
  discarded. Fields/errors remain visible on definite server rejection.
- Network failures, 30-second timeouts, server failures, and unexpected successful
  status codes do not prove a write failed. The form disables another save and
  offers explicit **Review warehouses**, which closes/discards the draft and
  refreshes the collection. It does not infer success or automatically retry POST.
- After an acknowledged save, the collection reloads and the app shows persistent,
  dismissible save feedback. If that refresh fails, the feedback continues to say
  the save succeeded and directs the user to list Retry. It never repeats the write.
- Error messages are frontend-authored; raw server bodies are not displayed.

The transport follows the current fetch-based API-01 setup, without introducing
Axios, a second cache, or new dependencies. Shared form exit/modal helpers gained
pending locks so item/demo callers retain the same default behavior.

## Files and handoff

- `features/warehouses/api/warehouseApi.ts`: record adaptation, detail GET and writes.
- `features/warehouses/LiveWarehousesPage.tsx`: raw collection to card/status binding.
- `features/warehouses/LiveWarehouseFormRoute.tsx` and `hooks/useWarehouse.ts`: fresh
  detail read, recovery and live create/edit callback binding.
- `app/LiveApp.tsx`: resource ownership, route/origin composition and saved feedback.
- `WarehouseFormModal.tsx`: async form handling; `useFormExit` / `FormModal`: pending
  navigation locks shared with the existing forms.

Warehouse deletion, decoded live inventory, warehouse inventory browsing, and item
mutations are separate tickets. The list still uses API-01's loading/error policy
when refreshing; it does not add a stale snapshot cache.

## Local setup and acceptance

Follow [backend setup](../../backend/README.md). The repository now provides a
credential-free `backend/.env.example`; real credentials belong in ignored `.env`.
The backend needs PostgreSQL and `IMAGES_FOLDER_PATH` even for warehouse requests.

```sh
npm run dev
```

On a configured development database, open `/warehouses`, create a warehouse,
reload and verify it persists, edit its location, reload again and verify that
change. Also try an invalid edit ID, stop the backend to check errors/Retry, and
confirm that `/demo.html` still uses local data independently.

Automated checks are available through `npm test -w frontend`,
`npm run typecheck -w frontend`, `npm run build -w frontend`, and `npm run lint`.
Tests exercise the real components and request boundaries with controlled HTTP
responses, including rejected/pending/uncertain writes and failed list refreshes.
Those responses do not establish PostgreSQL persistence. Live database acceptance
requires the local environment above; no database credentials were available
during implementation.

Verified on 10 November 2026: the full frontend test command passed, including
85 Vitest tests and 20 screen/SSR checks. Typecheck, production build, repository
lint, and changed-file formatting passed. System Chromium passed 25 additional
checks with intercepted HTTP responses, including POST/PATCH payloads, pending
Back/Escape safeguards, rejected/uncertain drafts, Retry, and layouts at 320,
768, and 1280 px. Desktop list and narrow modal screenshots were inspected.
These are frontend protocol/browser checks; real PostgreSQL persistence and
manual screen-reader/native-zoom acceptance remain pending.
