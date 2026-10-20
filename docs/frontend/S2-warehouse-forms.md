# S2-04: warehouse create/edit modals

Branch: `feature/warehouse-create-edit-modals`, targeting `frontend-phase-0`.
This ticket includes the common form-support commit described in
`S2-form-foundation.md`. Item creation is a separate branch and is not enabled
by this ticket.

Warehouses → Add warehouse opens `/warehouses/new`; each card's Edit warehouse
opens `/warehouses/{id}/edit`. Both use the shared native modal with required
Warehouse name and Physical location. IDs and reported counts are read-only.
Create starts blank; edit fixes its baseline on entry and submits normalized
changed fields only. An unchanged edit cannot save. Validation provides field
errors and linked summaries. Failed local saves retain inputs.

The existing demo actions update the shared collection, warehouse lookups and
item-location names. Successful saves return to the actual origin and announce
the local change. Direct links use the warehouse collection as the modal's
deterministic background. Missing warehouses have a recovery view. Cancel,
Escape, Back and navigation protect dirty drafts through one discard dialog;
Keep editing preserves the form and its focus.

Local changes survive client navigation and reset on reload. There is no API
write or browser persistence. Item creation, item editing/deletion and full
warehouse details remain separate tickets.

Checks: `npm test -w frontend`, `npm run typecheck -w frontend`,
`npm run build -w frontend`, and `git diff --check`. Browser journeys cover create,
edit, renamed item lookups, validation, unchanged edits, dirty Back/Escape,
missing IDs, rejected saves and narrow layout. Preview rejections at
`/tests/forms-preview.html?case=save-error&form=warehouse` or `&form=edit`.

Live request lifecycle, persistence, screen-reader acceptance and native browser
zoom acceptance are outside this branch's verification.
