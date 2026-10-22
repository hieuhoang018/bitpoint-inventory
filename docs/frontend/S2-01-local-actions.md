# S2-01: synchronous local inventory actions

Implemented against S2-01 in the 17 October 2026 frontend plan and the relevant
data, state ownership, scalar-edit, and warehouse-deletion rules in design 1.1.
The supplied documents are requirements references; their separate documentation,
form, routing, and integration tasks are not all part of this work package.

## State and callback handoff

`frontend/src/main.tsx` mounts `DemoInventoryProvider` above the router. The provider
starts from a fresh copy of the maintained fixtures and exposes current items,
warehouses, and stable action callbacks through `useDemoInventory()`. `App` passes
these current arrays to the existing inventory and warehouse screens. Future
route containers can select details and bind callbacks through the same hook.

State changes are immutable and synchronous. A ref holds the latest committed
snapshot between batched React renders, so two creates, a create followed by an
edit, or a delete followed by a warehouse eligibility check see preceding actions
in the same event. Action validation runs before committing; thrown errors leave
the snapshot and ID allocation unchanged. This is React demo state, not an async
service, query cache, or request simulator.

| Callback                       | Input                      | Result                                                                |
| ------------------------------ | -------------------------- | --------------------------------------------------------------------- |
| `createItem(values)`           | `NewDemoItem`              | New item ID                                                           |
| `updateItem(id, changes)`      | Partial `ItemScalarValues` | Synchronous completion; missing item throws                           |
| `deleteItem(id)`               | Exact text ID              | `true` if removed; `false` if already absent                          |
| `createWarehouse(values)`      | Name and physical location | New warehouse ID                                                      |
| `updateWarehouse(id, changes)` | Partial name/location      | Synchronous completion; missing warehouse throws                      |
| `deleteWarehouse(id)`          | Exact text ID              | `true` if removed; `false` if already absent; blocked deletion throws |

Contracts are in `frontend/src/demo/model.ts`. Callbacks accept **validated,
normalized domain values**, not raw React Hook Form objects or HTTP DTOs. S2-03
schemas and the form tasks own required/decimal/duplicate validation and trimming:
blank optional text/quantity becomes `null`; populated decimal values remain text;
blank nickname rows are removed and populated rows become strings. Do not pass
raw drafts to these actions. The local create action additionally rechecks that
at least one location exists and every selected warehouse still exists at submit.

Item edits explicitly copy only name, barcode, price, serial number, and unit.
Omitted/undefined changes preserve existing values; `null` deliberately clears
optional metadata and `"0"` remains a value. Nicknames, existing locations and
quantities, photographs, and IDs cannot be updated. A unit edit does not convert
quantities. Creates copy nickname/location arrays, generate tuple location keys,
and strip UI-only location IDs or extra fields. New photographs start as null.
Duplicate barcodes, serials, and warehouse names are not rejected by this demo.

Warehouse edits permit only name and location. Renames update matching embedded
location names as well as the shared warehouse lookup, retaining all coordinates,
quantities, keys, and unknown references. Derived counts always use current items.
Fixture-reported counts remain separate, unchanged snapshots; a new warehouse
starts with a reported count of zero. They are never rewritten as derived counts.

Deletion of an item removes its entire record and all its locations globally.
A warehouse can be deleted only with no current location references and a zero
reported count. A reference blocks deletion even if its quantity is zero or null.
Deleting all known items does not erase a contradictory fixture-reported count.
There is no cascade or relocation. Confirmation UI is S2-08; callers must obtain
the user's confirmation before invoking the delete callback.

`DemoActionError.code` distinguishes `item-not-found`, `warehouse-not-found`,
`location-required`, `warehouse-in-use`, and `warehouse-count-conflict` so future
forms can retain drafts and explain local prerequisites. These are not guessed
backend status codes or network outcomes.

IDs increment with `BigInt` and are stored as canonical integer text. Per-session
high-water marks prevent reuse after deletion. Warehouse allocation also reserves
unresolved location references, so a new record cannot accidentally acquire the
locations of an unknown warehouse. This is demo identity allocation, not a backend
ID-generation or numeric-serialization contract.

## Navigation and verification

Collection detail links use React Router links, preserving mounted demo state on
ordinary navigation while retaining native new-tab behavior. A fresh mount/reload
restores fixtures; there is no browser storage or API write. New-tab entry starts
its own fixture-backed demo, consistent with the reset notice.

Two pre-existing router-migration issues blocked baseline checks: navigation tests
imported deleted `parseRoute.ts`, and the screen preview used the old sidebar
callback signature without a router. Tests now exercise `matchAppRoute` and its
current ID validation, and the preview uses a MemoryRouter.

Verified on 18 October 2026: typecheck, all 25 Node/SSR checks, the production
build, all 15 browser harness assertions, and `git diff --check` passed.

Reproduce the checks:

- `npm run typecheck -w frontend`: application and browser harness types.
- `npm test -w frontend`: 25 Node/SSR checks, including 10 focused action checks
  for immutable updates, supported fields, exact values, identity, prerequisites,
  metadata/count consistency, deletion and fresh fixture copies.
- `npm run build -w frontend`: production typecheck and Vite build.
- `/tests/demo-provider.html` on the Vite server: browser harness using React
  StrictMode, the real provider and App, batched actions, client links, Back,
  warehouse navigation, current-reference guards, rerenders and reset on remount.

Form screens, raw-value schemas, save feedback, detail/dialog presentation and
confirmation UI remain their separately scheduled tasks. Live HTTP validation,
server integrity, persistence, and mutation recovery remain Sprint 5 work.
