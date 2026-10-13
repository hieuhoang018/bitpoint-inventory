# S1-01 API fixture proposal

Status: **proposed; backend agreement pending**. These are synthetic inputs for
contract review, not captured responses or application fallback data. They are
outside `src` and must never replace a failed live request. S1-03 owns the test
runner and expanded executable fixtures; S1-04 owns decoding and HTTP behavior.

## Response bodies

| File | Proposed use | Expected result after S1-04 |
| --- | --- | --- |
| [items.json](items.json) | GET `/api/items`, 200 | Accept all four items and all seven locations |
| [warehouses.json](warehouses.json) | GET `/api/warehouses`, 200 | Accept three warehouses; 200 still needs service verification |
| [empty-collection.json](empty-collection.json) | Either collection, 200 | Successful empty data, never an error |
| [invalid-reads.json](invalid-reads.json) | Decoder rejection cases | Reject the entire supplied body at `fieldPath`; never drop individual bad records |

For detail fixtures, use an individual object from the matching collection.
`invalid-reads.json` is a case catalog: feed each case's `body` to the named
decoder, not the enclosing catalog. Paths use `$` for the root and zero-based
array indices. Runtime decoder assertions are pending S1-04.

## Expected interpretation

| Case | Fixture evidence | Expected frontend contract / DESIGN scenario |
| --- | --- | --- |
| Multiple locations | Item 123 has three locations at warehouses 1 and 2 | One item, all three locations; T01 |
| Same-position occupants | Items 123 and 124 share `(1, A, 03, 02)` | Two occupants with independent quantities; T08 |
| Duplicate textual barcode | Items 123 and 124 share `00123456789` | Leading zeros and both records retained; T03, T18 |
| Optional serial | Item 124 has null; the service kit omits it | Normalize both to null; do not require serial; T14 |
| Quantity semantics | 5, 0, null, `2.500`, -1.25, `0`, and omission | Text quantities preserve meaning/precision; null and omission become untracked; T05 |
| Missing unit | Fasteners have null unit and quantity `0` | Zero with an explicit missing-unit label; T06 |
| Exact coordinates | Item 123 uses `03` / numeric 3 and `02` / numeric 2 | Numeric values become text; leading-zero labels stay distinct; T07 |
| Key delimiters | Fasteners use `A\|B, 03` and `A, B\|03` | JSON tuple keys differ even though delimiter-joined strings could collide |
| Large textual ID | Service kit ID `9007199254740993` | Retain exact ID without Number conversion; T12 |
| Decimal precision | Cable price `0.0001234567890123456789` | Preserve returned text, no fixed scale/currency or write-format promise; T12 |
| No locations / metadata | Service kit has empty arrays and omitted nullable fields | Item remains visible; optional display fields normalize to null; T09, T14 |
| Missing warehouse | Fasteners reference warehouse 999 | Both locations survive with ID and unavailable-name fallback; T10 |
| Counts disagree | Warehouses 1/2 report 152/84 but each has two distinct fixture items | Label reported and derived counts separately; global count is four; T11 |
| Known empty warehouse | Warehouse 3 reports zero and has no fixture references | Candidate only; deletion still needs fresh real-service evidence |
| Image references | `/images/123.jpg`, null, omission, `/images/missing.jpg` | Paths do not prove image serving; future image tests supply success/failure/delay; T41 |
| Unknown fields | Fasteners contain `futureMetadata` | Ignore it without changing known fields |

String IDs/decimals and textual bay/location values are **defensive read cases**
from DESIGN §4, not proof that the current API promises those encodings. The
multi-location fixture includes deliberate schema/API ambiguities for review.

## Transport and lifecycle scenarios to materialize in S1-03/S1-04

| Scenario | Stub or sequence | Expected result |
| --- | --- | --- |
| Detail invalid/missing | GET detail returns 400 / 404 | Invalid-link / missing-resource failure, never an empty object |
| Unavailable collection | GET collection returns 404 | Endpoint unavailable, never `[]` |
| Independent failures | Items 200 + warehouses 500, and inverse | Successful resource remains usable |
| Read refresh fails | First 200, then network rejection/timeout/500 | Retain snapshot key/time and show stale state |
| Search changes | A succeeds; B starts; A's late result arrives | A never overwrites or counts as current B results |
| Cancellation | Abort obsolete read | Silent cleanup; timeout remains a distinct failure |
| Bad JSON | 200 with raw text `{` | Decode failure with null field path |
| Nonfinite numbers | Inject NaN/Infinity into decoder input in a test | Reject; these values cannot be represented in JSON fixtures |
| Bodyless write | POST 201, PATCH 200, DELETE 204 with no body | Acknowledge without JSON parsing or a returned ID |
| Rejected / uncertain write | Documented rejection vs connection loss after dispatch | Definite failure vs uncertain outcome; no automatic retry |
| Saved then failed refresh | Write acknowledged, subsequent GET fails | Mutation stays confirmed; read snapshot becomes stale |

Lossy decimal **input serialization** is a later write test, separate from accepting
precise decimal strings on reads. No successful write fixture closes C08 or C15.

## Backend review record

Frontend owner: D1. Backend reviewer: **unassigned**. Review date and service
revision: **pending**. No team approval or real-service acceptance is recorded.

- [ ] Backend confirms full collection/detail fields, omission/null rules, and examples.
- [ ] Backend confirms ID/NUMERIC encodings and exact coordinate read/write behavior.
- [ ] Backend defines `itemCount` and verifies collection success/error statuses.
- [ ] Backend supplies representative captured responses (including empty and failure).
- [ ] D1 records agreed fixture changes, reviewer, date, and evidence here.

Open questions and enabling evidence are in the
[contract register](../../../docs/frontend/S1-01-contracts.md#contract-register).
