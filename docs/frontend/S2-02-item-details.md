# S2-02: item details and route-backed dialogs

Implemented on 19 October 2026 against S2-02 in the frontend development plan and
design 1.1 sections 6.3, 7.3, 8.7 and 14.1. The documents supply requirements for
this task; their separate documentation, form, deletion and API work packages
were not interpreted as additional implementation requests.

## Content and ownership

`ItemDetailRoute` selects the requested item from the current demo provider.
The reusable `ItemDetailsContent` accepts records/state/callbacks. Item routes
always render it in a native dialog over the inventory. It shows the exact item
ID, main name, every nickname, all storage locations, barcode, serial number,
price and quantity unit. It makes no supplier, currency or item-wide quantity
assumptions. Decimal text and coordinate labels remain exact; null quantities
say “Not tracked”, zero remains zero, and missing metadata says “Not set”.

Warehouse names use the current lookup and retain ID fallbacks. Locationless
items explicitly say “No storage locations recorded”. A record removed while
open immediately becomes “Item no longer exists”. The local origin collection
already shares the updated state, so no network refresh is needed.

The photograph has stable geometry, descriptive alternative text, eager loading
for details, and `object-fit: contain`. Root-relative same-origin image paths are
preserved. Unsupported paths render a placeholder without an image request;
broken images fall back independently of metadata and are not retried in a loop.
The current fixture image paths have no supplied image files, so their normal
demo appearance is the unavailable-photo placeholder. No upload or image server
was added.

Ready, missing, loading and error are explicit presentation states. Loading and
error appearances are available in `/screens.html`; Retry changes the preview
synchronously. They are not claims of implemented HTTP lifecycle behavior.

Edit/Delete footer controls expose optional callbacks for later tasks. The current
route leaves them disabled with explanatory text: item editing belongs to S2-05
and confirmation/deletion UI to S2-08. No button navigates to an unfinished form
or deletes records without confirmation.

## Route and dialog behavior

- `createBrowserRouter` and `RouterProvider` replace the declarative BrowserRouter.
  React Router remains the only history owner; the demo provider stays above it.
- An unmodified inventory detail click captures a relative origin URL, background
  location, scroll coordinates, initiating-link ID, session marker and navigation
  token. An in-memory registry retains the authoritative captured data.
- Origins are accepted only for a known token/session and the matching item path.
  Values supplied in history state cannot override the stored URL or focus target.
  New tabs, direct entry and reloads have no matching session registry. They still
  open a modal over `/items`, with Close returning to `/items` using replacement
  navigation. Untrusted history state never supplies the background or close URL.
- Opening an overlay preserves the mounted collection, its query/hash and scroll.
  One native dialog uses `showModal`, focuses its heading, locks background scroll,
  and uses the native cancel event for Escape. There is no additional Escape
  listener or stacked dialog. Backdrop dismissal is off by default.
- Close/Back returns to the captured history entry. Focus returns to the initiating
  link, or the inventory heading when that item is gone. Forward can restore the
  known overlay. The route focus hook does not steal focus or scroll from a modal.
- The desktop dialog is 680 px wide, with fixed header/footer and independently
  scrolling content. Below 768 px it fills the viewport and stacks metadata.
  The content region can receive keyboard focus for scrolling.

Only the implemented inventory collection currently establishes an overlay
origin. Shelves and warehouse-inventory origins can reuse the same approach when
their collection routes are implemented. Dirty forms, edit/cancel replacement
navigation and delete confirmation remain their scheduled tasks.

## Verification

Automated checks:

- `npm run typecheck -w frontend` and `npm run build -w frontend`.
- `npm test -w frontend`: 32 Node/SSR checks, including origin trust, complete
  detail metadata/locations, exact values, missing/unknown records, loading/error
  states, unsupported photo paths and direct-entry modals with forged state.
- `/tests/demo-provider.html`: 36 browser assertions with the Data-mode memory
  router and React StrictMode. These cover current-state updates, one dialog,
  initial focus, preserved background DOM, non-overlapping content, Close/Back/
  Forward/Escape, query/hash/scroll/focus return, missing-link fallback, remount
  reset, direct-entry modal recovery, photo failure and invalid IDs.

Additional browser inspection confirmed real Ctrl-click/new-tab entry, real
reload from an overlay, native Escape, keyboard access to the scrolling region,
680 px desktop dialog width, and full-screen layout without horizontal overflow
at a 320 px viewport. These checks are not a full screen-reader or WCAG audit.

Visual evidence:

- [Desktop dialog](screenshots/item-details-dialog-1280.png)
- [Narrow dialog](screenshots/item-details-dialog-320.png)

Live GET detail freshness, unavailable-service recovery and origin revalidation
remain Sprint 5 integration work. No inventory API request or persistent browser
storage was introduced.
