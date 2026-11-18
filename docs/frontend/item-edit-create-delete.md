# App

- Pass warehouses as props to ItemEditRoute

# LiveApp

- Change notices to use custom notice hook
- Backend integrations (warehouses, items,
- Return has been changed to LiveAppRoutes and LiveFormRoute

# LiveAppRoutes

- Similar to AppRoutes, contains conditional rendering of the "traditional" non-modal views, but with live version
- Includes rendering for
  - Warehouses / LiveWarehousesPage
  - All items / LiveInventoryPage
  - Shelves (currently unused)
  - Fallback page (unrouted paths)

# InventoryContainer

- Call useInventorySearch with warehouseId and true instead of just warehouseId and the used boolean parameter "live" defaults do false.

# LiveInventoryPage

- Change Add item button to be Add item

# ItemCreateModal

- Remove manufacturer and devicetype from scalar fields
- Receive them as props <-- possibility to receive them from parent by fetch
- Add null manufacturerId and devicetypeId default values to form
- Add dropdowns for selecting manufacturer and devicetype
- Change hint to show that photograph upload is not availabe.

TODO:

- Connect photograph upload
- Use manufacturers and device types, they are currently not fetched or cant create them here.

# LiveFormRoute

- Similar router than AppRoutes, but for modals.
- Includes rendering for
  - LiveWarehouseFormRoute <-- Routing element which renders warehouse creation or edit
  - ItemDetailsRoute (+ delete since this owns it)
  - LiveItemFormRoute <-- Routing element which renders item creation or edit

# LiveItemFormRoute

- Renders:
  - Item creation modal
  - Error view if schema parse itemId !== undefined <-- CHANGE TO MODAL
  - ItemEditFormRoute

TODO:

- Change error view to modal or something more reasonable

# LiveItemEditRoute

- Owner of ItemEditForm
- Basically receives props, renders error modals if needed or the ItemEditForm

TODO:

- Condition if (collection.isPending) renders html <p>Loading item...</p> instead of modal.
- Nickname editing
- Location editing
- Photograph editing

# inventoryRead

- Change logic to prevent faulty path. Previous logic resulted to double slash entered to url api/images//pic.jpg (or api//images/pic.jpg cant remember for sure)

# useDeleteItem

- Tanstack query
- Used for item deletion
- There was removeQueries or similar function but having it right after onSuccess
  caused 404 on item lookup. I believe this was because onDelete the user was routed
  to items and there's fetch which might mess that up. Or if the user query state didnt update and fetch was performed for items/:id instead of all items. Never the less this implementation works.

# useInventorySearch

- Changes are related to Waiting for search text to show up and work

# details.api

- Was originally only for getting item details but includes item related api stuff

# Schemas

- Changed to match recent DB updates (11th of Nov and before)

# useCollection.old.ts

- Removed, together with the unused `CollectionStatus.tsx`.

# patch.ts

- `buildItemPatch(draft, baseline)` compares the edit form with the original item and returns only the changed fields (`{}` when nothing changed).
- The live edit route does not call it: `ItemEditForm` already computes the changes, so `LiveItemEditRoute` validates them with `itemPatchSchema` before sending the PATCH.
- `ItemEditForm` now awaits `onSave`, so the modal closes only after the PATCH succeeds and a failed save shows the error message.

# Modal dialog

- AI help to fix state handling to never get stuck on UI or URL result actions. Was made to handle actions which involve modals, history forward/backwards or going from delete -> back to details modal -> delete -> confirm delete. These scenarios froze the UI scroll like modal does and user needs to refresh. This solution looks like a lot but compared to other stuff that I came across, is nothing.

# Tests

All suites pass (node 62, vitest 148, mjs 20).

- `item-edit.test.ts`: `buildItemPatch` returns `{}` when nothing changed instead of throwing.
- `useLiveInventorySearch`: the typed search is tracked as state and reset after Back/Forward restores a search, so going forward commits immediately again.
- `LocationFiltersJourney`: the demo `ItemEditRoute` uses demo data again. It had been switched to the live API and never received the item.
- `screens.test.mjs`: both commented-out tests are re-enabled. The inventory test was restored from develop; the direct-route test is wrapped in `QueryClientProvider`.
- Create, edit and delete were checked by hand against the local backend.
- No automated tests cover the live create/edit/delete routes and hooks yet.

# OVERALL TODO regarding this update

- Test new features
- Add tests for live create/edit/delete (LiveItemFormRoute, LiveItemEditFormRoute, useCreateItem/useUpdateItem/useDeleteItem)
- Fix component specific todos
- Clean code:
  - Remove local demo stuff only
  - Create custom hooks / move some logic to own files
  - Make more sensible namings / if demo stuff is removed remove live from in front of the names

# GENERAL TODO

- Add item not found to ItemDetails for when item fetch by id fails and cant be shown
- Edit locations
- Location editing
- Photograph editing
- Nickname editing
- Editing an item changes the item name on details immediately (locally and not through fetch)
