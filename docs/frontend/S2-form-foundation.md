# Sprint 2 form support and ticket branches

Warehouse create/edit and item creation are separate tickets. Both branches start
from the same form-support commit on top of `frontend-phase-0`:

- `feature/warehouse-create-edit-modals`: warehouse create/edit UI only.
- `feature/item-creation-modal`: item creation UI only.

The common commit provides React Hook Form/resolver dependencies, native modal
form layout, linked validation summaries, dirty-navigation/discard handling,
origin restoration, local save feedback and development previews. Feature route
registrations are kept in separate files, so either ticket can merge first and
does not enable the other ticket's absent form. The shared commit is identical
in both histories and is merged only once.

Both PRs can target `frontend-phase-0`. After the first merges, the second should
contain only its own ticket differences. No backend integration or API persistence
is included. The original `feature/sprint-2-create-modals` branch and commit
`8ce930b` are preserved as the published combined backup; do not merge that branch
as well as the split tickets.

`npm test -w frontend` discovers TypeScript test files, allowing each ticket to
carry its own schema tests. Use `npm run typecheck -w frontend` and
`npm run build -w frontend` as before. The test-only form preview supports
`?case=empty` and `?case=save-error`, with `&form=warehouse` or `&form=edit` for
warehouse forms; only forms implemented in the current branch are available.
