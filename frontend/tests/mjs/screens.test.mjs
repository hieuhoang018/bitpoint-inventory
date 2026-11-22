import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

let server;
let InventoryPage;
let WarehousesPage;
let demoItems;
let demoWarehouses;
let ItemDetailsContent;
let App;
let DemoInventoryProvider;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    server: { middlewareMode: true, ws: false, watch: null },
    logLevel: "error",
  });
  ({ InventoryPage } = await server.ssrLoadModule(
    "/src/features/inventory/index.ts",
  ));
  ({ ItemDetailsContent } = await server.ssrLoadModule(
    "/src/features/inventory/index.ts",
  ));
  ({ default: App } = await server.ssrLoadModule("/src/app/App.tsx"));
  ({ DemoInventoryProvider } = await server.ssrLoadModule(
    "/src/demo/DemoInventoryProvider.tsx",
  ));
  ({ WarehousesPage } = await server.ssrLoadModule(
    "/src/features/warehouses/index.ts",
  ));
  ({ demoItems, demoWarehouses } = await server.ssrLoadModule(
    "/src/demo/fixtures.ts",
  ));
});

after(async () => {
  await server?.close();
});

test("development transforms the browser entry and React modules with Fast Refresh enabled", async () => {
  // A production build and SSR skip the refresh wrapper. Exercise the same
  // client transform that Vite invokes when a browser requests these modules.
  for (const url of [
    "/src/main.tsx",
    "/src/app/LiveApp.tsx",
    "/src/demo/main.tsx",
    "/src/app/App.tsx",
    "/src/features/inventory/InventoryPageContainer.tsx",
  ]) {
    const result = await server.transformRequest(url);
    assert.ok(result?.code, `No development JavaScript returned for ${url}`);
    assert.match(result.code, /\/@react-refresh|jsxDEV/);
  }
});

const render = (Page, props) =>
  renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(Page, props)),
  );
const failure = {
  kind: "network",
  operation: "listItems",
  userMessage: "The data could not be loaded.",
};
const error = {
  kind: "error",
  title: "Unable to load records",
  failure,
  onRetry() {},
  retrying: false,
  stale: false,
};

test("inventory retains every location, precise values, missing metadata, and unknown warehouse IDs", () => {
  const html = render(InventoryPage, {
    items: demoItems,
    warehouses: demoWarehouses,
  });
  assert.equal((html.match(/role="rowheader"/g) ?? []).length, 4);
  assert.equal((html.match(/Quantity: /g) ?? []).length, 7);
  assert.match(html, /Quantity: 2\.500 kg/);
  assert.match(html, /Quantity: -1\.25 kg/);
  assert.match(html, /Quantity: 0 pieces/);
  assert.match(html, /Quantity: Not tracked/);
  assert.match(html, /Quantity: 0 \(unit not set\)/);
  assert.match(html, /Row A · Bay 03 · Position 02/);
  assert.match(html, /Row A · Bay 3 · Position 2/);
  assert.equal((html.match(/00123456789/g) ?? []).length, 2);
  assert.match(html, /Item ID 9007199254740993/);
  assert.match(html, /No storage locations recorded/);
  assert.doesNotMatch(html, /Warehouse ID/);
  assert.equal((html.match(/Warehouse name unavailable/g) ?? []).length, 2);
  assert.doesNotMatch(html, /href=/);
});

test("successful empty collections show zero counts and clear empty messages", () => {
  const inventory = render(InventoryPage, { items: [], warehouses: [] });
  assert.match(inventory, /0 item records/);
  assert.match(inventory, /No items yet/);
  assert.doesNotMatch(inventory, /<table/);
  const warehouses = render(WarehousesPage, { warehouses: [], items: [] });
  assert.match(warehouses, /0 warehouses/);
  assert.match(warehouses, /No warehouses yet/);
});

test("initial loading and errors do not present unavailable collections as zero or old records", () => {
  for (const status of [
    { kind: "loading", label: "Loading records", variant: "list" },
    error,
  ]) {
    const inventory = render(InventoryPage, { items: demoItems, status });
    assert.match(inventory, /<dt>Item records<\/dt><dd>Unavailable<\/dd>/);
    assert.doesNotMatch(
      inventory,
      /0 item records|Cordless Drill|No items yet/,
    );
    const warehouses = render(WarehousesPage, {
      warehouses: demoWarehouses,
      status,
    });
    assert.doesNotMatch(
      warehouses,
      /0 warehouses|Main Warehouse|No warehouses yet/,
    );
    if (status.kind === "loading") {
      assert.match(inventory, /aria-busy="true"/);
      assert.match(warehouses, /Loading records/);
    } else {
      assert.match(inventory, /The data could not be loaded\./);
      assert.match(warehouses, /<button[^>]*>Retry<\/button>/);
    }
  }
});

test("partial data keeps inventory locations and warehouse metadata without invented counts", () => {
  const inventory = render(InventoryPage, { items: demoItems });
  assert.equal((inventory.match(/Quantity: /g) ?? []).length, 7);
  assert.match(inventory, /<dt>Warehouses<\/dt><dd>Unavailable<\/dd>/);
  assert.match(inventory, /Warehouse names unavailable/);
  assert.doesNotMatch(inventory, /Warehouse ID/);
  assert.match(inventory, /Warehouse name unavailable/);
  const warehouses = render(WarehousesPage, { warehouses: demoWarehouses });
  assert.match(warehouses, /Main Warehouse/);
  assert.match(warehouses, /Helsinki/);
  assert.match(warehouses, /Inventory counts unavailable/);
  assert.match(warehouses, /<dt>Reported item count<\/dt><dd>152<\/dd>/);
  assert.doesNotMatch(
    warehouses,
    /<dt>Distinct items in inventory|<dt>Rows with stored items/,
  );
  assert.doesNotMatch(warehouses, /href=/);
});

test("stale errors retain readable records and their timestamp while disabling an active retry", () => {
  const fetchedAt = Date.UTC(2026, 9, 16, 9, 30);
  const status = { ...error, stale: true, fetchedAt, retrying: true };
  const inventory = render(InventoryPage, {
    items: demoItems,
    warehouses: demoWarehouses,
    status,
  });
  const warehouses = render(WarehousesPage, {
    warehouses: demoWarehouses,
    items: demoItems,
    status,
  });
  for (const html of [inventory, warehouses]) {
    assert.match(html, /Showing previously loaded data/);
    assert.match(html, /<time dateTime="2026-10-16T09:30:00\.000Z">/);
    assert.match(html, /<button[^>]*disabled=""[^>]*>Retrying…<\/button>/);
  }
  assert.equal((inventory.match(/Quantity: /g) ?? []).length, 7);
  assert.match(warehouses, /Main Warehouse/);
  assert.match(warehouses, /Distinct items in inventory/);
});

test("record links appear only for destinations explicitly supplied by the parent", () => {
  const inventory = render(InventoryPage, {
    items: demoItems,
    warehouses: demoWarehouses,
    getItemHref: (id) => (id === "123" ? "/items/123" : undefined),
  });
  assert.equal((inventory.match(/href=/g) ?? []).length, 1);
  assert.match(inventory, /href="\/items\/123"/);
  const warehouses = render(WarehousesPage, {
    warehouses: demoWarehouses,
    items: demoItems,
    getWarehouseHref: (id) => (id === "1" ? "/warehouses/1" : undefined),
  });
  assert.equal((warehouses.match(/href=/g) ?? []).length, 1);
  assert.match(warehouses, /href="\/warehouses\/1"/);
});

test("failed refreshes of an empty snapshot do not claim a current successful empty result", () => {
  const status = {
    ...error,
    stale: true,
    fetchedAt: Date.UTC(2026, 9, 16, 9, 30),
  };
  const inventory = render(InventoryPage, {
    items: [],
    warehouses: [],
    status,
  });
  const warehouses = render(WarehousesPage, {
    warehouses: [],
    items: [],
    status,
  });
  for (const html of [inventory, warehouses]) {
    assert.match(html, /Showing previously loaded data/);
    assert.match(html, /The data could not be loaded/);
    assert.doesNotMatch(html, /No items yet|No warehouses yet/);
  }
});

const detail = (item, extra = {}) =>
  render(ItemDetailsContent, {
    itemId: item.id,
    state: { kind: "ready", item },
    warehouses: demoWarehouses,
    presentation: "page",
    titleId: "detail-title",
    onClose() {},
    ...extra,
  });

test("details show every location and supported metadata without currency or supplier assumptions", () => {
  const html = detail(demoItems[0]);
  assert.match(html, /<h1 id="detail-title"[^>]*>Cordless Drill<\/h1>/);
  assert.match(html, /All storage locations/);
  assert.equal((html.match(/Quantity: /g) ?? []).length, 3);
  assert.match(html, /Row A · Bay 03 · Position 02/);
  assert.match(html, /Row A · Bay 3 · Position 2/);
  assert.match(html, /Secondary Warehouse/);
  assert.match(html, /Quantity: Not tracked/);
  assert.match(html, /Quantity: 0 pieces/);
  assert.match(html, /Power drill/);
  assert.match(html, /<dt>Barcode<\/dt><dd>00123456789<\/dd>/);
  assert.match(html, /<dt>Serial number<\/dt><dd>SN123456<\/dd>/);
  assert.match(html, /<dt>Price<\/dt><dd>149\.9<\/dd>/);
  assert.match(html, /href="\/items"/);
  assert.match(html, /Editing and deletion are not available yet/);
  assert.doesNotMatch(html, /Supplier|€|\$/);
  assert.match(detail(demoItems[1]), /0\.0001234567890123456789/);
  assert.match(detail(demoItems[1]), /Quantity: -1\.25 kg/);
});

test("details explain locationless items, null metadata, zero price and unknown warehouses", () => {
  const empty = detail(demoItems[2]);
  assert.match(empty, /No storage locations recorded/);
  assert.match(empty, /No photograph available for Service kit/);
  for (const field of [
    "Device type",
    "Manufacturer",
    "Barcode",
    "Serial number",
    "Price",
    "Quantity unit",
  ]) {
    assert.ok(empty.includes(`<dt>${field}</dt><dd>Not set</dd>`), field);
  }
  const unknown = detail(demoItems[3]);
  assert.doesNotMatch(unknown, /Warehouse ID/);
  assert.equal((unknown.match(/Warehouse name unavailable/g) ?? []).length, 2);
  assert.match(unknown, /<dt>Price<\/dt><dd>0<\/dd>/);
  const partial = detail(demoItems[0], { warehouses: undefined });
  assert.equal((partial.match(/Quantity: /g) ?? []).length, 3);
  assert.match(partial, /Warehouse names unavailable/);
  assert.doesNotMatch(partial, /Main Warehouse/);
});

test("dialog detail content uses its own labeled heading and identical complete records", () => {
  const html = detail(demoItems[0], { presentation: "dialog" });
  assert.match(html, /<h2 id="detail-title"[^>]*>Cordless Drill/);
  assert.match(html, />Close<\/button>/);
  assert.match(html, /aria-label="Item details content" tabindex="0"/);
  assert.equal((html.match(/Quantity: /g) ?? []).length, 3);
});

test("detail loading, missing and failure are distinct and do not show record metadata", () => {
  for (const state of [
    { kind: "loading" },
    { kind: "missing" },
    { kind: "error", failure, onRetry() {}, retrying: false },
  ]) {
    const html = detail(demoItems[0], { state });
    assert.doesNotMatch(
      html,
      /Cordless Drill|<dt>Barcode|All storage locations/,
    );
    assert.equal((html.match(/disabled=""/g) ?? []).length, 2);
    if (state.kind === "loading") assert.match(html, /aria-busy="true"/);
    if (state.kind === "missing") assert.match(html, /Item no longer exists/);
    if (state.kind === "error") assert.match(html, />Retry<\/button>/);
  }
});

test("unsupported photograph paths produce placeholders without image requests", () => {
  for (const photographPath of [
    null,
    "https://other.example/photo.jpg",
    "//other.example/photo.jpg",
    "data:image/svg+xml,x",
    "javascript:alert(1)",
    "file:///image.jpg",
    "/\\other.example/photo.jpg",
  ]) {
    const html = detail({ ...demoItems[0], photographPath });
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /No photograph available for Cordless Drill/);
  }
  assert.match(
    detail(demoItems[0]),
    /<img[^>]*src="\/images\/123.jpg"[^>]*alt="Cordless Drill"/,
  );
});

test("direct item details and forms render over collections without trusting supplied origins", () => {
  const renderRoute = (pathname) => {
    const router = createMemoryRouter(
      [{ path: "*", element: createElement(App) }],
      {
        initialEntries: [
          {
            pathname,
            state: {
              itemDetailOrigin: {
                session: "forged",
                token: "forged",
                url: "https://other.example",
                background: { pathname: "/warehouses" },
              },
            },
          },
        ],
      },
    );
    const client = new QueryClient();
    const html = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client },
        createElement(
          DemoInventoryProvider,
          {
            initialData: {
              items: [
                {
                  ...demoItems[0],
                  name: "Current name",
                  manufacturerId: "1",
                  deviceTypeId: "2",
                },
              ],
              warehouses: demoWarehouses,
            },
          },
          createElement(RouterProvider, { router }),
        ),
      ),
    );
    router.dispose();
    client.clear();
    return html;
  };
  const html = renderRoute("/items/123");
  assert.match(html, /Current name/);
  assert.match(html, /<dialog[^>]*aria-label="Current name"/);
  assert.match(html, /<dt>Device type<\/dt><dd>Example device type<\/dd>/);
  assert.match(html, /<dt>Manufacturer<\/dt><dd>Example manufacturer<\/dd>/);
  assert.doesNotMatch(html, /Cordless Drill|https:\/\/other\.example/);
  for (const [pathname, title, collection] of [
    ["/items/123", "Current name", "All items"],
    ["/items/123/edit", "Edit item", "All items"],
    ["/items/new", "Add item", "All items"],
    ["/items/999", "Item no longer exists", "All items"],
    ["/items/999/edit", "Item not found for editing", "All items"],
    ["/warehouses/new", "Add warehouse", "Warehouses"],
    ["/warehouses/1/edit", "Edit warehouse", "Warehouses"],
  ]) {
    const routeHtml = renderRoute(pathname);
    assert.equal((routeHtml.match(/<dialog/g) ?? []).length, 1, pathname);
    assert.match(routeHtml, new RegExp(`<dialog[^>]*aria-label="${title}"`));
    assert.match(routeHtml, new RegExp(`<h1[^>]*>${collection}</h1>`));
  }
  assert.match(renderRoute("/items/invalid"), /Invalid Item ID/);
  assert.doesNotMatch(renderRoute("/items/invalid/edit"), /<dialog/);
});

const searchPresentation = (changes = {}) => ({
  query: "00123456789",
  modeLabel: "Barcode",
  filters: [],
  controls: createElement("input", {
    id: "test-search",
    "aria-label": "Search inventory",
    type: "search",
  }),
  searchInputId: "test-search",
  sort: "name-asc",
  onSortChange() {},
  onReset() {},
  onClearSearch() {},
  onClearFilters() {},
  ...changes,
});

test("search results retain global counts while displaying only matching locations and full-detail links", () => {
  const html = render(InventoryPage, {
    items: [demoItems[0], demoItems[1]].map((item) => ({
      ...item,
      locations: [item.locations[0]],
    })),
    allItems: demoItems,
    warehouses: demoWarehouses,
    search: searchPresentation(),
    getItemHref: (id) => `/items/${id}`,
  });
  assert.match(html, /<dt>Item records<\/dt><dd>4<\/dd>/);
  assert.match(html, /2 item records · 2 matching locations/);
  assert.equal((html.match(/Quantity: /g) ?? []).length, 2);
  assert.equal((html.match(/role="rowheader"/g) ?? []).length, 2);
  assert.match(html, /Other locations available \(2\)/);
  assert.match(
    html,
    /id="item-other-locations-link-123"[^>]*href="\/items\/123"/,
  );
  assert.doesNotMatch(html, /Row B · Bay rack-west/);
  assert.match(html, /Barcode: “00123456789”/);
  assert.match(html, /<label[^>]*for="inventory-sort"/);
});

test("no-results feedback preserves controls, criteria, zero counts, sort and a recovery action", () => {
  const html = render(InventoryPage, {
    items: [],
    allItems: demoItems,
    warehouses: demoWarehouses,
    search: searchPresentation({
      query: "<missing & barcode>",
      filters: [{ label: "Shelf bay", value: "03" }],
      sort: "name-desc",
    }),
  });
  assert.match(html, /No matching items/);
  assert.match(html, /0 item records · 0 matching locations/);
  assert.match(html, /&lt;missing &amp; barcode&gt;/);
  assert.match(html, /Shelf bay: 03/);
  assert.match(html, /value="name-desc" selected=""/);
  assert.match(html, />Clear search and filters<\/button>/);
  assert.match(html, /id="test-search"/);
  assert.doesNotMatch(html, /No items yet|<table/);
});

test("filters-only and warehouse no-results feedback explain scope and provide a scope-preserving reset", () => {
  const html = render(InventoryPage, {
    items: [],
    allItems: demoItems,
    warehouses: demoWarehouses,
    search: searchPresentation({
      query: "",
      filters: [{ label: "Shelf row", value: "Z" }],
    }),
  });
  assert.match(html, /Matching items may exist outside the selected location/);
  assert.match(html, /Shelf row: Z/);
  assert.match(html, />Clear search and filters<\/button>/);
  assert.doesNotMatch(html, /No items yet/);
});

test("globally empty inventory has create/prerequisite guidance rather than a failed-search explanation", () => {
  const html = render(InventoryPage, {
    items: [],
    allItems: [],
    warehouses: [],
    search: searchPresentation(),
    emptyActions: createElement(
      "a",
      { href: "/warehouses/new" },
      "Create warehouse",
    ),
  });
  assert.match(html, /No items yet/);
  assert.match(html, /Create a warehouse before adding your first item/);
  assert.match(html, /href="\/warehouses\/new"/);
  assert.doesNotMatch(html, /No matching items/);
});

test("search loading and initial failure keep criteria but suppress old results and false zero counts", () => {
  for (const status of [
    { kind: "loading", label: "Searching inventory", variant: "list" },
    error,
  ]) {
    const html = render(InventoryPage, {
      items: demoItems,
      allItems: demoItems,
      warehouses: demoWarehouses,
      search: searchPresentation(),
      status,
    });
    assert.match(html, /Barcode: “00123456789”/);
    assert.match(html, /id="test-search"/);
    assert.match(html, /<dt>Item records<\/dt><dd>4<\/dd>/);
    assert.doesNotMatch(
      html,
      /matching locations|No matching items|No items yet|Cordless Drill|<table/,
    );
  }
});

test("stale search results label old counts, and stale empty snapshots never claim a completed no-match", () => {
  const status = { ...error, stale: true, fetchedAt: Date.UTC(2026, 9, 28, 8) };
  const populated = render(InventoryPage, {
    items: [demoItems[0]],
    allItems: demoItems,
    warehouses: demoWarehouses,
    search: searchPresentation(),
    status,
  });
  assert.match(
    populated,
    /Previously loaded: 1 item record · 3 matching locations/,
  );
  assert.match(populated, /Showing previously loaded data/);
  assert.match(populated, /Cordless Drill/);
  const empty = render(InventoryPage, {
    items: [],
    allItems: demoItems,
    warehouses: demoWarehouses,
    search: searchPresentation(),
    status,
  });
  assert.match(empty, /Showing previously loaded data/);
  assert.doesNotMatch(empty, /No matching items|No items yet/);
});
