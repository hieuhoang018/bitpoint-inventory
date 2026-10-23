# S1-01: shared frontend data contracts

Prepared 11 October 2026. Code and fixture proposals are ready for review.
**Backend fixture agreement and peer review remain pending**, so the work package
has not met the plan's complete Definition of Done.

## Scope and source authority

This implements the S1-01 foundation: DTOs, display models, resource/mutation
state, error interfaces, a contract register, and concrete fixture proposals.
S1-02 owns shell/UI interfaces, S1-03 owns test infrastructure, and S1-04 owns
transport, runtime decoders, adapters, and resource controllers. The health-check
screen remains the existing application; these types do not implement inventory
reads, forms, or routing.

Inputs supplied beside this repository:

- `frontend_dev_plan.md`: S1-01 and the required fixture set.
- `frontend-design.md`: §2 contract register, §3 architecture, §4 models,
  §5 transport, §10 state, §13 errors, and T01–T14/T27/T42 acceptance scenarios.
- `APIDocs.md`: endpoint fields, search parameters, and documented statuses.
- `DB_schema_bitpoint.md`: SQL types, nullable fields, keys and relationships.
- `G16-ProjPlan-v1.md`: location/search priorities and delivery expectations.

The supplied documents are requirements/reference material. Their instructions
for earlier documentation exports are not part of this implementation. DB/API
establish backend behavior; unresolved conflicts remain explicit below.

## Public interfaces and boundary rules

Import shared types with `import type` from
[`frontend/src/shared/model/index.ts`](../../frontend/src/shared/model/index.ts).
These modules have no React, network, storage, or runtime dependencies.

| Module                                                     | Responsibility                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [dto.ts](../../frontend/src/shared/model/dto.ts)           | Item, location and warehouse read DTOs, collection types, defensive numeric/text alternatives                                   |
| [views.ts](../../frontend/src/shared/model/views.ts)       | Text IDs/coordinates/decimals, normalized nullable fields, complete location arrays, warehouse-name fallback and reported count |
| [errors.ts](../../frontend/src/shared/model/errors.ts)     | Discriminated HTTP/network/timeout/decode failures and safe diagnostic context                                                  |
| [resource.ts](../../frontend/src/shared/model/resource.ts) | Independent read snapshots, active request identity, and separate mutation status                                               |

DTO fields and arrays are readonly to prevent consumers from mutating shared
snapshots. `IdText` and `DecimalText` are ordinary string aliases; neither the
aliases nor DTO annotations validate data. Future adapters must accept `unknown`,
validate it, then return DTOs/views. A cast of `response.json()` is not validation.

Decoder and adapter obligations for S1-04:

- Require identity/name, complete nickname/location arrays, non-null members,
  warehouse name/location/count, and all location coordinates/references.
- Validate safe integer numeric IDs, integer-string IDs without Number coercion,
  finite decimal numbers and decimal-string syntax. Reject unsafe numeric IDs;
  precision already lost in incoming JSON numbers cannot be recovered.
- Validate reported counts as safe nonnegative integers. Quantities and prices
  have no documented nonnegative constraint and may be fractional or negative.
- Preserve textual coordinates exactly; stringify valid numeric bay/position
  values. `03` and `3` must remain different. Do not trim existing labels.
- Normalize omitted nullable metadata/quantity to null in views. Empty required
  collections are valid; missing/null required collections are invalid. Ignore
  unknown response fields; one malformed member fails the whole resource.
- Keep every location, including missing warehouse lookups. Compose keys using
  `JSON.stringify([itemId, warehouseId, row, bay, location])`.
- Preserve decimal text, including significant digits; no assumed currency or
  rounding. No item-level quantity or aggregate across different units exists.
- Map warehouse `itemCount` to `WarehouseView.reportedItemCount`; derive distinct
  counts elsewhere and label them separately.

There are no writable DTOs in this package. A read DTO must not become a write
payload: photographs and existing nickname/location collections have no writable
contract, and coordinate/large-ID serialization is unresolved. Form drafts will
own raw strings, stable row keys and validation separately in the later packages.

## Resource state invariants

`data`, `requestKey`, and `fetchedAt` describe one last successful snapshot. They
are all null until success, and all populated together thereafter. An empty array
is populated successful data. `fetchedAt` is Unix epoch milliseconds from the
successful read, not the time a refresh starts or fails.

`activeRequest` is the one added field beyond DESIGN §10.1. It separates the
pending key/generation from the snapshot's key. Each controller keeps its own
monotonically increasing generation counter, including after completion, and
accepts a response only if both active key and generation still match. Controllers
and AbortControllers remain outside this data-only interface.

| Situation               | phase   | Snapshot                      | error                                          | isRefreshing | activeRequest              |
| ----------------------- | ------- | ----------------------------- | ---------------------------------------------- | ------------ | -------------------------- |
| Not requested           | idle    | None                          | null                                           | false        | null                       |
| Initial load            | loading | None                          | null                                           | false        | Current key/generation     |
| Success, including `[]` | ready   | Current                       | null                                           | false        | null                       |
| Same-key refresh        | ready   | Retained current-key data     | null, or retained refresh failure during retry | true         | Current key/new generation |
| Initial failure         | error   | None                          | Failure                                        | false        | null                       |
| Refresh failure         | error   | Retained last success (stale) | Failure                                        | false        | null                       |
| Different-key request   | loading | Previous snapshot, if any     | null                                           | false        | New key/new generation     |
| Different-key failure   | error   | Previous snapshot, if any     | Failure                                        | false        | null                       |

The owning hook knows its requested key. Display current results only if that
key matches `requestKey`; prior search data must never supply a current result
count or current empty state. Different-key requests show loading placeholders.
Same-key refreshes keep content visible. Staleness is derived from snapshot-key
mismatch or a retained snapshot with a failed refresh, not a successful empty
array. Retain a failed-refresh error while retrying that key so starting a retry
does not mark stale data fresh; clear it on success. No independent stale flag
duplicates these facts. The interface documents
these invariants; future reducers/controllers must enforce and test transitions.

Items, warehouses, search, and details each own a separate `ResourceState`.
Warehouse failure must not hide readable item locations. Server snapshots and
mutation state remain in memory, separate from navigation, drafts, notifications,
and the persistent list/grid preference.

`MutationState.failed` means definite rejection; `uncertain` means a dispatched
write may have committed. Confirmed writes remain confirmed if refresh fails.
Future controllers allow one pending submission, never automatically retry a
mutation, and require reconciliation after uncertainty. This package establishes
the type vocabulary only; write execution belongs to S2-01.

## Failure contract

`ApiFailure.kind` distinguishes HTTP, network, timeout and decoding failures.
HTTP failures require a numeric status; other kinds carry no HTTP status.
`DecodeFailure.fieldPath` identifies a malformed field or is null for JSON parse
failure. Diagnostic context contains operation/path/status only, not inventory
payloads. `userMessage` is frontend-authored safe text.

Status interpretation belongs to the operation: detail 404 means missing;
collection 404 means unavailable, not empty; DELETE 404 means already absent.
Search/detail 400 and documented mutation rejection are distinct from uncertain
writes. Canceled obsolete reads are silent cleanup, while timeout is a failure.
No field-error envelope, serial-conflict status, authentication flow, or mutation
response body is assumed. Future transport acknowledges expected POST/PATCH/DELETE
statuses without parsing a body. No failure classifier is implemented in S1-01.

## Contract register

All IDs retain the DESIGN identifiers. "Decision" describes frontend policy;
it does not assert implementation or backend verification. D1 owns coordination
and records closure evidence. Backend/deployment roles below are reviewers to be
assigned, not people who have already agreed.

| ID  | Gap / frontend treatment                                            | Status and evidence needed                                                                                                                          |
| --- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| C01 | One item can have many locations; preserve all                      | Decision from DB/API; review multi-location fixture                                                                                                 |
| C02 | Quantity is nullable NUMERIC per location; unit belongs to item     | Decision; verify null/zero/fraction/negative responses                                                                                              |
| C03 | Supplier absent from DB/API                                         | Unsupported; omitted from contracts                                                                                                                 |
| C04 | Generated warehouse ID is not a business code                       | Decision; no synthetic `WH-01` identifier                                                                                                           |
| C05 | Barcode is nullable text, not unique                                | Decision; duplicate/leading-zero fixture proposed                                                                                                   |
| C06 | Serial uniqueness is backend-owned                                  | Open: backend rejection examples; no guessed 409 or field message                                                                                   |
| C07 | Price currency and per-unit meaning unspecified                     | Decision: plain Price with no assumed scale/currency                                                                                                |
| C08 | DB text coordinates conflict with numeric API examples              | **Creation blocked**: backend must document coordinate and warehouse-ID wire formats and prove `03`/`3`/text round trips                            |
| C09 | Image serving/upload/removal contract incomplete                    | Open serving dependency; upload/removal deferred. Deployment must supply working returned paths and routing                                         |
| C10 | Browser storage is not the inventory source of truth                | Decision: only list/grid preference persists                                                                                                        |
| C11 | Collection PATCH semantics undocumented                             | Deferred: existing nicknames, locations and their quantities remain read-only                                                                       |
| C12 | Occupied-warehouse deletion behavior unspecified                    | **Occupied deletion blocked**; backend must enforce referential integrity; empty deletion also needs working endpoint and fresh reads               |
| C13 | No server warehouse/shelf filters, sorting, pagination or shelf API | Decision: derive locally from documented arrays                                                                                                     |
| C14 | Error and mutation bodies unspecified                               | Open: backend status/body examples, including bodyless success. Acknowledgements must not depend on JSON/ID                                         |
| C15 | BIGINT/NUMERIC can exceed JavaScript precision                      | Open: backend encoding examples and lossless round trips. Reject unsafe numeric IDs; preserve decimal strings. No arbitrary-precision write promise |
| C16 | `itemCount` counting semantics unknown                              | Open: backend definition/examples; display reported separately from derived distinct counts                                                         |
| C17 | Item foreign keys lack cascading deletion                           | **Item deletion gated** on backend confirmation of dependent-row cleanup and failure atomicity; one DELETE only                                     |
| C18 | Existing items may lack locations; POST requires locations          | Decision: accept empty reads; require at least one complete location on creation                                                                    |
| C19 | Physical shelf dimensions/order unspecified                         | Optional shelf deferred; no invented capacity or empty positions                                                                                    |
| C20 | Search matching can change                                          | Open: backend examples for five modes; render returned results without claiming exact/fuzzy matching                                                |

Additional Sprint 1 dependency: `backend/src/app.ts` currently registers only
`/api/health`. Complete item/warehouse GET endpoints, collection 200 behavior,
empty responses, and failure cases need real-service verification in S1-07.
Fixture success is not integration evidence.

## Fixture handoff and acceptance

The [fixture proposal](../../frontend/fixtures/api/README.md) contains concrete
success/empty/malformed bodies, expected interpretations, planned transport
sequences, and an unchecked backend-review record. It covers T01, T03, T05–T14
and defines inputs for T27/T42. Those scenarios are **pending**, not passing
application tests. Synthetic values are not customer performance/usability data.

Next coordination step: D1 and the assigned backend developer review this exact
fixture set, record accepted encodings or amendments, and attach service response
evidence with reviewer/date/revision. S1-03 then uses the agreed cases in the
automated test entry point; S1-04 implements the runtime boundary. Creation and
deletion gates remain open until their specific evidence is available.

## Local verification evidence

Verified on 11 October 2026 using the installed workspace dependencies:

- Frontend TypeScript check passed:
  `node node_modules/typescript/bin/tsc --project frontend/tsconfig.json --noEmit`.
- Production build passed: `node ../node_modules/vite/bin/vite.js build` from
  `frontend`. Vite initially hit a sandbox `EPERM` resolving `src/main.tsx`; the
  approved rerun outside the sandbox succeeded. These two commands perform the
  same checks as the frontend typecheck/build scripts; npm was not on PATH.
- An in-memory TypeScript compiler check accepted both proposed collection DTOs,
  normalized view/state examples, and seven expected-invalid type usages
  (numeric display IDs/coordinates, undefined normalized price, snapshot array
  mutation, HTTP/network status misuse, and an ambiguous warehouse count field).
- A Node fixture sanity check parsed all four JSON files, checked documented
  item/location/count/identity examples and the 16 malformed-body case entries,
  and verified local documentation links.
- `git diff --check` passed.

These checks establish compile-time compatibility and fixture consistency.
Runtime decoder, controller, browser inventory, and live backend acceptance
checks await their implementation packages. No new test runner or runtime
dependency was introduced.
