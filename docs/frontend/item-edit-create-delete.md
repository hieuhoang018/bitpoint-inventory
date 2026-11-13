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
- Includes old useCollection implementation
- Will be removed if I have time after writing this document.

# patch.ts
- Change the need to compare changes here and return if the changes have keys.

# Modal dialog
- AI help to fix state handling to never get stuck on UI or URL result actions. Was made to handle actions which involve modals, history forward/backwards or going from delete -> back to details modal -> delete -> confirm delete. These scenarios froze the UI scroll like modal does and user needs to refresh. This solution looks like a lot but compared to other stuff that I came across, is nothing.

# Some tests were fixed

# Failing tests

## 1. tests/vitest/useLiveInventorySearch.test.tsx > 
 FAIL  tests/vitest/useLiveInventorySearch.test.tsx > live search commit lifecycle > replaces typing history and immediately restores saved keys on Back/Forward
AssertionError: expected { keyword: 'latest', …(22) } to match object { keyword: 'latest', …(3) }
(19 matching properties omitted from actual)

- Expected
+ Received

  {
-   "committedQuery": "latest",
-   "isSearchPending": false,
+   "committedQuery": "old",
+   "isSearchPending": true,
    "keyword": "latest",
    "warehouseId": "17",
  }

 ❯ tests/vitest/useLiveInventorySearch.test.tsx:96:35
     94|       await result.current.navigate(1);
     95|     });
     96|     expect(result.current.search).toMatchObject({
       |                                   ^
     97|       keyword: "latest",
     98|       committedQuery: "latest",

Noticed: I changed it after commit https://github.com/hieuhoang018/bitpoint-inventory/commit/08941a5ede7882c9871458d969fe969723862b83 which fixed
the search trigger not being instant but use the 300ms debounce. Cant think of a way to fix cuz the fix which caused this error wasnt pretty easy to come up.

## 2. & 3. tests/mjs/screens.test.mjs

Commented out for spam log atm

test("inventory retains every location, precise values, missing metadata, and unknown warehouse IDs", () => {

and

test("direct item details and forms render over collections without trusting supplied origins", () => {

Cant get this code to work. So much failior in all aspects, rendering, routing, 
html structure, texts, EVERYTHING.

## 4. LocationsFiltersJourney.test.tsx

Don't know what to do, I have no clue on where to even begin. AI doesnt help and
it just gets frustrating.

× recomputes all-items search after an edit and restores filters even when the originating item is hidden 1196ms

 FAIL  tests/vitest/LocationFiltersJourney.test.tsx > all-items and detail filter journeys > recomputes all-items search after an edit and restores filters even when the originating item is hidden
 
TestingLibraryElementError: Unable to find role="dialog" and name "Edit item"

## 5 & 6 item edit tests

Havent really had time to check these as Im running out of time now. Didnt get them working in 10 minutes so I write this.

✖ failing tests:

test at tests\node\item-edit.test.ts:1:896
✖ normalized equivalent text and decimal drafts produce no patch (1.9325ms)
  ZodError: [
    {
      "code": "custom",
      "path": [],
      "message": "There are no changes to save"
    }
  ]
      at buildItemPatch (C:\kurssit\bitpoint-inventory\frontend\src\shared\lib\patch.ts:22:26)
      at TestContext.<anonymous> (C:\kurssit\bitpoint-inventory\frontend\tests\node\item-edit.test.ts:42:20)
      at Test.runInAsyncScope (node:async_hooks:213:14)
      at Test.run (node:internal/test_runner/test:1095:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:777:18)
      at Test.postRun (node:internal/test_runner/test:1224:19)
      at Test.run (node:internal/test_runner/test:1152:12)
      at async startSubtestAfterBootstrap (node:internal/test_runner/harness:358:3)

test at tests\node\item-edit.test.ts:1:1196
✖ clearing optionals sends null while zero remains numeric zero (2.6356ms)
  ZodError: [
    {
      "code": "custom",
      "path": [],
      "message": "There are no changes to save"
    }
  ]
      at buildItemPatch (C:\kurssit\bitpoint-inventory\frontend\src\shared\lib\patch.ts:22:26)
      at TestContext.<anonymous> (C:\kurssit\bitpoint-inventory\frontend\tests\node\item-edit.test.ts:71:5)

# OVERALL TODO regarding this update
- Make existing tests pass: check if tests arent up to date or if implementation is wrong
- Test new features
- Fix component specific todos
- Clean code:
    - Remove old unused files / local demo stuff only
    - Create custom hooks / move some logic to own files 
    - Make more sensible namings / if demo stuff is removed remove live from in front of the names

# GENERAL TODO
- Add item not found to ItemDetails for when item fetch by id fails and cant be shown
- Edit locations
- Location editing
- Photograph editing
- Nickname editing
- Editing an item changes the item name on details immediately (locally and not through fetch)