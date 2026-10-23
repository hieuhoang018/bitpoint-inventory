# S1-02: frontend UI foundation

Prepared 12 October 2026. The preparation deliverables are implemented; peer
review and merge remain pending. This package establishes the visual foundation
and shared interfaces for S1-05, not completed inventory pages or API integration.

## Sources and scope

The supplied `frontend_dev_plan.md` assigns S1-02 CSS tokens, shell structure,
component conventions, route ownership, and shared field/status/dialog interfaces.
`frontend-design.md` §§3, 6–7, 9–10 supplies their architecture and behavior.
`APIDocs.md` and `DB_schema_bitpoint.md` retain authority over data and writes;
`G16-ProjPlan-v1.md` prioritizes readable controls and finding item locations.
Instructions about earlier documentation/PDF work in these references are not
additional implementation tasks.

Implemented here:

- Design tokens, baseline styles, and responsive shell structure.
- Presentational `AppShell`, `SidebarNav`, `Breadcrumbs`, and `PageHeader`.
- Explicit browser route declarations, ownership, and navigation/query types.
- Field, validation-summary, status-panel, and native-dialog prop interfaces.
- The existing health check rendered inside the BitPoint shell. No unavailable
  inventory destination is exposed as an active navigation link.

S1-05 implements route parsing, the History controller/notifications, guarded link
interception, native dialog lifecycle, reusable field controls and status panels.
S1-04 owns inventory HTTP/decoding; S1-06 owns inventory rendering; S1-03 owns the
automated test entry point/CI. No new dependency or backend endpoint is needed here.

## Files and CSS conventions

| File                                                                                  | Responsibility                                                                                         |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [tokens.css](../../frontend/src/shared/styles/tokens.css)                             | Named colors, typography, spacing, radii, focus, target size and shell dimensions                      |
| [global.css](../../frontend/src/shared/styles/global.css)                             | Box sizing, text/form defaults, focus rings, panels, reduced motion                                    |
| [AppShell.tsx](../../frontend/src/shared/ui/AppShell/AppShell.tsx)                    | Landmarks, skip link, brand, navigation disclosure and page slots; uses `Breadcrumbs` and `SidebarNav` |
| [AppShell.css](../../frontend/src/shared/ui/AppShell/AppShell.css)                    | Shell layout rules; narrow/tablet/desktop adaptation                                                   |
| [Breadcrumbs.tsx](../../frontend/src/shared/ui/Breadcrumbs/Breadcrumbs.tsx)           | Breadcrumb trail and its props                                                                         |
| [PageHeader.tsx](../../frontend/src/shared/ui/PageHeader/PageHeader.tsx)              | Page heading, description and actions slot                                                             |
| [SidebarNav.tsx](../../frontend/src/shared/ui/SidebarNav/SidebarNav.tsx)              | Main navigation links                                                                                  |
| [navigation.ts](../../frontend/src/shared/model/navigation.ts)                        | Navigation section and link types                                                                      |
| [routes.ts](../../frontend/src/app/routing/routes.ts)                                 | Browser route declarations and parsed-route union                                                      |
| [navigation.contract.ts](../../frontend/src/app/routing/navigation.contract.ts)       | Query defaults, origin metadata, state and controller action contracts                                 |
| [fields.ts](../../frontend/src/shared/contracts/fields.ts)                            | Field/control associations, controlled raw text/select values, ordered errors                          |
| [StatusPanel.types.ts](../../frontend/src/shared/ui/StatusPanel/StatusPanel.types.ts) | Loading, empty, stale/error and banner interfaces                                                      |
| [dialog.ts](../../frontend/src/shared/contracts/dialog.ts)                            | Controlled native-dialog, dismissal and focus interfaces                                               |

`src/index.css` imports tokens and global rules once. Component styles are imported
by their component. Use `.component__element` class names, modifier attributes for
state, and shared tokens rather than copying literal colors/spacing into features.
Keep feature-only components in their feature directory; promote components to
`shared/ui` only when they have a shared responsibility.

The 4/8/12/16/24/32/40 px spacing scale is represented in rem at the default
16 px root. Body/secondary text is 16/14 px; headings are 32 px (26 px below 768).
Panels/fields have 8 px radii, dialogs 12 px, actions a minimum 44 px target, and
focus a 3 px ring with 3 px offset. The dark navigation uses a white focus ring
so active blue links retain a contrasting ring. Visible labels and states remain
necessary; color alone does not communicate meaning.

| Viewport          | Shell behavior                                                               |
| ----------------- | ---------------------------------------------------------------------------- |
| Below 768 px      | 16 px gutters, single-column header/actions, collapsed navigation disclosure |
| 768–1023 px       | 24 px gutters, wrapping heading/actions row, collapsed navigation disclosure |
| 1024 px and above | 40 px gutters, 240 px persistent navigation, 72 px minimum breadcrumb header |

Content is capped at 1320 px. Header heights may grow to accommodate wrapping.
Media queries use literal 768/1024 px values because CSS custom properties cannot
drive media-query conditions; keep those literals aligned across stylesheets.
The compact navigation expands in normal document flow, so it does not trap
focus or require modal semantics. Its button exposes expanded/controls state;
Escape within the navigation or toggle closes it and returns focus to the toggle.
Native dialogs and their full-screen narrow layout remain S1-05 work.

## Component ownership and accessibility

Shared UI receives readonly values and intent callbacks, never fetches inventory,
modifies History, persists drafts, or reads a global feature store. The shell owns
only its local navigation disclosure state. Page controllers select actions,
resource states, messages, links and active sections. Contexts for navigation,
server data and notifications stay separate; forms retain their own raw drafts.

Use named PascalCase exports and explicit `*Props` interfaces. Callbacks use
`onValueChange`, `onRetry`, and `onRequestClose` to describe intent, not hidden
side effects. Inputs remain controlled; no shared control converts decimal text
to Number, invents a barcode rule, trims an existing coordinate, or owns validation.

`AppShell` renders one main landmark and a skip link whose target is focusable.
`PageHeader.titleId` identifies a focusable h1 for later route/fallback focus.
The app supplies only usable links. `SidebarNav` uses actual hrefs and assigns
`aria-current` from `activeSection`; null selects nothing. Breadcrumbs preserve
ordered ancestor links and render the final entry as current text. No link handler
intercepts modified clicks or new tabs in this package.

### Fields and validation

`FormFieldProps.control` is a render function receiving the native control's ID,
required/disabled flags and ARIA associations. The implementation must render a
visible label with htmlFor, uniquely identified hint/error text, and pass both
hint/error IDs through `aria-describedby`; errors set `aria-invalid`. The control
must spread those props onto the actual input/select/textarea, not a wrapper.

`TextFieldProps` retains raw string values; `inputMode=decimal` is a keyboard hint
on a text input. `SelectFieldProps` receives readonly value/label options. Field
errors persist until corrected/discarded. `ValidationSummaryProps` takes ordered
field-ID/message entries and a ref for focus after failed submit; render links to
the invalid controls. Validation timing, dirty state, stable repeatable-row keys,
submission locking and error clearing belong to the form controller.

### Status panels

`StatusPanelProps` is a discriminated union over loading, empty, error and banner
props. Empty requires a successful current-key result and distinguishes the whole
collection from a filtered result. `ErrorPanelProps.stale=true` requires a snapshot
timestamp; an initial failure has none. Retry intent and pending retry state are
explicit. Failure text comes from S1-01's frontend-authored `ApiFailure.userMessage`.

Loading regions announce their label once; decorative skeleton shapes are hidden
from assistive technology. Panels default to a polite announcement, with `off`
available when a parent already announces. Persistent errors, uncertain outcomes
and blocked dependencies stay in the affected region. A success banner cannot
override a failed refresh or replace authoritative mutation state. None of these
renderers is implemented yet; the health check's live status is local starter UI.

### Dialogs

`ModalDialogProps` is controlled by `open`, with a labeled title and an optional
description/descriptionId pair. Focus refs support an initial target, initiating
control and required page-heading fallback. Destructive confirmation passes the
Keep/Cancel control as its initial focus target. `busy` describes pending content;
`closePolicy` is allow, confirm-discard or blocked (pending/uncertain writes).

The S1-05 wrapper must call showModal after mount, close on cleanup, and handle
native cancel through one dismissal policy. Escape, close button, and opt-in
backdrop dismissal all send the same close intent; the controller decides when
open becomes false. A blocked dismissal stays open. A discard confirmation replaces
content through the single dialog controller; never stack native modals. Cleanup
must not dispatch a new navigation intent. Restore initiating focus if connected,
otherwise the supplied heading. Full focus/dirty/pending behavior is an obligation
of the future implementation, not behavior provided by a TypeScript interface.

## Route ownership and handoff

`routeContracts` is an ordered declaration, **not an executable matcher or enabled
menu**. `/items/new` and `/warehouses/new` precede ID routes. Root declares the
future replace to `/items`; unmatched paths and invalid IDs are explicit union
members owned by the app. No `/api` path is a browser page.

| Route                            | Controller owner | Presentation                                    |
| -------------------------------- | ---------------- | ----------------------------------------------- |
| `/`                              | app              | Replace to `/items` when routing is implemented |
| `/items`                         | inventory        | Collection page                                 |
| `/items/new`                     | inventory        | Standalone form or one route-backed overlay     |
| `/items/{itemId}`                | inventory        | Standalone detail or one route-backed overlay   |
| `/items/{itemId}/edit`           | inventory        | Standalone form or replacement overlay          |
| `/warehouses`                    | warehouses       | Collection page                                 |
| `/warehouses/new`                | warehouses       | Standalone form or one route-backed overlay     |
| `/warehouses/{warehouseId}`      | warehouses       | Warehouse detail/inventory page                 |
| `/warehouses/{warehouseId}/edit` | warehouses       | Standalone form or one route-backed overlay     |
| `/shelves`                       | shelves          | Optional explorer, deferred                     |
| Unknown path / invalid ID        | app              | Local fallback without invalid API requests     |

The app alone parses full path segments, validates integer-text IDs without Number
coercion, normalizes trailing slashes with replaceState and sets active sections.
Each feature owns its controller/content, not URL parsing or a History listener.
S1-05 must notify subscribers on pushState, replaceState and popstate; unsubscribe
on cleanup. Intercept only unmodified primary same-origin application links;
retain native download, external-link and new-tab behavior.

`InventoryQuery` covers all documented query keys. Defaults are empty search,
all-fields mode, null location filters, list view and name-ascending sort. URL
view overrides the stored list/grid preference. The query controller must retain
unknown-but-valid filters, normalize invalid enumerations, fix warehouse scope
on warehouse detail, and reset descendant filters when a parent changes. It must
not send local location filters to the API or silently widen a filtered result.

`OverlayOrigin` contains the originating URL (including query), background route,
active section, scroll, focus target and app history index. Direct loads start
with null origin/index and render standalone content with a safe collection
backlink. Trust only validated application-owned history metadata. Route edits
replace the current overlay; closing/deletion follows DESIGN §6.3 without stacking
or reopening a deleted record. Future dirty-navigation guards restore known history
deltas before asking to discard, never push duplicate entries, and use best-effort
beforeunload only while dirty. Scroll restoration waits for origin content/data.

## Verification and remaining acceptance

Verified on 12 October 2026:

- Frontend TypeScript checking passed using the installed TypeScript CLI.
- Production Vite build passed. The sandbox initially blocked realpath access;
  the approved build outside the sandbox succeeded.
- An in-memory TypeScript check accepted field/status/dialog examples, rejected
  six invalid interface usages and checked that declared route names cover the
  route contract. It did not install a test runner or create application fixtures.
- Local documentation links and CSS token references were checked; diff whitespace
  validation passed.
- Browser inspection at 1280 px confirmed the 240 px sidebar and 72 px header;
  768 px confirmed 24 px content gutters. At 375 px the heading is 26 px and gutters
  are 16 px. The 1280/768/375/320 px layouts had no horizontal page overflow;
  desktop and narrow screenshots were inspected. The compact Menu target is 44 px
  high at 320 px.
- Keyboard Enter opens the compact navigation and updates expanded state;
  Escape closes it and leaves focus on Menu. Activating Skip to content focuses
  the main landmark. The visible page has one h1, labeled navigation/breadcrumb
  regions and a live connection status.

The local preview initially timed out against the sandboxed server; restarting
Vite outside the sandbox allowed browser verification. The backend was not running
during these UI checks and the health status displayed `unreachable`; this is not
inventory API integration evidence.

Full route/direct-link/Back–Forward, field/dialog interaction, screen-reader,
200% browser zoom and inventory acceptance scenarios remain assigned to S1-05/08
and later packages. Local shell checks do not claim T34–T44 complete, peer review,
or merge.
