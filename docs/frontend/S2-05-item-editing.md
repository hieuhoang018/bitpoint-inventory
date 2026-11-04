# S2-05 — Scalar item editing

Implemented 21 October 2026 against the supplied frontend development plan and
frontend-design.md v1.1, especially §§6.3, 8.9, 8.11 and 11.1–11.5/11.9.

## Behavior

- Edit name, barcode, price, serial number and quantity unit from details or a
  direct `/items/:itemId/edit` URL. Native modified-click/new-tab edit links work.
  Every entry opens a modal over inventory, including reloads. Cancel and Save
  replace editing with the detail modal; Close returns to the captured origin or
  `/items` when there is no origin. Missing items also show modal recovery.
- React Hook Form owns raw inputs with fixed defaults. Zod reports field errors
  without changing typed text. Invalid submissions focus the ordered summary;
  each link focuses its field, and failed fields revalidate on change.
- Trim-aware scalar differences omit unchanged fields. Blank optionals become
  null; zero remains zero; identifiers retain leading zeros. Decimal formatting
  equivalents do not enable Save. New numeric values must round-trip through
  JSON's numeric representation without changing their canonical decimal value.
  Existing precise read prices can remain untouched during another field's edit.
- Demo updates keep price as decimal text. The future wire helper converts only
  changed prices to numbers; no HTTP request is dispatched by the demo.
- Nicknames, all locations, quantities and photos remain read-only. The unit note
  explains that the label affects every location and amounts are not converted.
- A changed source record never overwrites the draft. A visible notice offers
  explicit Reload and discard, which resets both the baseline and dirtiness.
- Save updates shared demo state and replaces edit with details. A dismissible
  polite demo-success message expires after five seconds. Local callback failure
  keeps inputs and a persistent error. A synchronous lock prevents repeated writes.
- Dirty Cancel/Escape, links and browser Back/Forward use `useBlocker`; Keep calls
  reset and Discard calls proceed. Confirmation replaces the active dialog's
  content while keeping the form owner mounted, including direct-entry forms.
  Keep receives initial focus; the prior control regains it on dismissal.
- The beforeunload listener is installed only while dirty or protected and removed
  after completion/unmount. It cannot guarantee recovery or prevent forced reload.

## Files and dependencies

- `features/inventory/components/ItemEditForm`: form, errors, read-only groups,
  stale notice, feedback appearances and single-dialog confirmation.
- `features/inventory/hooks/useItemEditGuard`: Router blocker and unload listener.
- `shared/utils/schemas/item-edit.schema`: raw scalar-only schema.
- `shared/lib/buildItemChanges`, `shared/lib/patch`: normalized domain/wire diffs.
- `app/routing/ItemEditRoute` and existing origin navigation: demo bindings and
  replacement transitions. Private session origins accept matching edit routes.
- React Hook Form 7.90.0 and @hookform/resolvers 5.4.0 are pinned with the root
  lockfile. They typecheck and run with installed React 19 and Zod 4.6.7. Resolver
  6.0.0's optional peer dependency conflict was avoided without forcing resolution.

The lifecycle follows the [React Router blocker API](https://reactrouter.com/api/hooks/useBlocker)
and [React Hook Form resolver API](https://github.com/react-hook-form/resolvers).

## Verification

- `npm run typecheck -w frontend` — passed.
- `npm test -w frontend` — all 40 tests passed, including eight new scalar
  validation/difference tests.
- `npm run build -w frontend` — passed. Rollup removes two misplaced pure
  annotations from the installed Zod package; these are dependency warnings.
- `/tests/item-edit.html` — all 29 browser lifecycle assertions passed for fixed drafts,
  no-op Save, linked errors, null/zero values, single-dialog discard, Back/Forward,
  origin query/focus restoration, cleanup, missing/invalid records, failure,
  stale reload and same-tick duplicate submits.
- Browser checks of actual History Back/Keep/Discard/Forward and modal errors.
- Inspected 1280 × 900 and 320 × 740 dialog layouts. At 320 px the document has no
  horizontal overflow, form contents scroll, and Close/Cancel/Save are 44 px tall.

Screenshots: [desktop](screenshots/item-edit-dialog-1280.jpg) and
[narrow](screenshots/item-edit-dialog-320.jpg).

## Preview and integration boundary

Integration with `frontend-phase-0` preserves item creation and warehouse
create/edit dialogs alongside item editing. Shared create validation keeps precise
decimal text for demo state, while the numeric API payload schema still rejects
values that would round during serialization. The combined suite passes 44 tests,
and `/tests/item-edit.html` passes 37 lifecycle checks, including warehouse
create/edit, item creation, and editing a newly created item without changing its
precise price or locations. Type checking and the production build also pass.

Select Edit item at `/screens.html` for ready, loading, missing, error, missing
warehouse lookup, stale source, pending, rejected and uncertain examples. In the
stale example, edit a field then use Update source record to expose the notice.
Scenario switching intentionally resets preview instances.

Pending/uncertain appearances block controls and silent departure, but no fake
network, timeout or reconciliation service was added. Live fresh-detail gates,
PATCH dispatch, server rejections, cache refresh and uncertain-write recovery
remain Sprint 5 work. Native browser unload prompts and screen-reader speech are
browser/assistive-technology dependent; this is not a full WCAG certification or
cross-browser acceptance claim. No inventory or draft persistence was added.
