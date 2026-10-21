# S2-06: item creation modal

Branch: `feature/item-creation-modal`, targeting `frontend-phase-0`. This ticket
includes the common form-support commit described in `S2-form-foundation.md`.
Warehouse create/edit UI is a separate branch and is not enabled by this ticket.

All items → Add item opens `/items/new` in the existing native modal.
`/items/new?warehouseId=2` preselects a known warehouse; ordinary creation starts
with a blank selection. Missing context blocks Save with recovery guidance.
Direct links use the inventory collection as a deterministic modal background.

The form uses React Hook Form, `useFieldArray` keys and the existing Zod rules.
It starts with one optional nickname and one required location, supports adding
and removing either row type, and provides linked validation summaries. It
preserves barcodes/IDs/coordinates as text and exact decimal values, including
zero, fractions and signed quantities. Commas remain part of nicknames; exact
trimmed nickname/location duplicates are rejected. Duplicate barcodes remain
valid. There is no currency, supplier or writable photograph assumption.

`itemCreateValuesSchema` exposes the shared validated shape before the existing
numeric API-payload transform. The form adapts nickname object rows and maps
schema errors back to their registered paths. Its local callback receives only
normalized domain data; it rechecks current warehouse prerequisites before
committing. Save updates shared inventory/counts and announces a demo-only save.
Changes survive client navigation and reset on reload.

Dirty Cancel/Escape/Back/navigation uses the common single-dialog discard guard,
and Keep editing retains the draft and focus. Rejected local saves retain inputs.
No warehouses disables Save. The Create warehouse prerequisite link is exposed
only when the separate warehouse ticket is installed; route registration enables
it automatically after merging both branches. Existing fixtures allow item
creation to be demonstrated independently before that merge.

Checks: `npm test -w frontend`, `npm run typecheck -w frontend`,
`npm run build -w frontend`, and `git diff --check`. Browser journeys cover valid
multi-location creation/detail inspection, required/duplicate errors, field-array
removal, dirty confirmation, context prefill, missing prerequisites and layouts
at 320/768/1280 px. Explicit previews:
`/tests/forms-preview.html?case=empty` and `?case=save-error`.

Live transport, numeric serialization safety, server persistence, manual
screen-reader acceptance and native browser zoom remain outside this verification.
