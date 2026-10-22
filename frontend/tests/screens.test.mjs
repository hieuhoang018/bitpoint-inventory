import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { MemoryRouter } from "react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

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
    root: fileURLToPath(new URL("../", import.meta.url)),
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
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
  assert.equal((html.match(/Warehouse ID 999/g) ?? []).length, 2);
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
  assert.match(inventory, /Warehouse ID 1/);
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
  assert.equal((empty.match(/<dd>Not set<\/dd>/g) ?? []).length, 4);
  const unknown = detail(demoItems[3]);
  assert.equal((unknown.match(/Warehouse ID 999/g) ?? []).length, 2);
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
  assert.match(html, /Demo data — changes reset on reload/);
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

test("direct detail routes use current demo data and never trust supplied overlay origins", () => {
  const renderRoute = (pathname) =>
    renderToStaticMarkup(
      createElement(
        MemoryRouter,
        {
          initialEntries: [
            {
              pathname,
              state: {
                itemDetailOrigin: {
                  session: "forged",
                  token: "forged",
                  url: "https://other.example",
                },
              },
            },
          ],
        },
        createElement(
          DemoInventoryProvider,
          {
            initialData: {
              items: [{ ...demoItems[0], name: "Current name" }],
              warehouses: demoWarehouses,
            },
          },
          createElement(App),
        ),
      ),
    );
  const html = renderRoute("/items/123");
  assert.match(html, /Current name/);
  assert.doesNotMatch(html, /<dialog|inventory-table|Cordless Drill/);
  assert.match(renderRoute("/items/999"), /Item no longer exists/);
  assert.match(renderRoute("/items/invalid"), /Invalid Item ID/);
});
