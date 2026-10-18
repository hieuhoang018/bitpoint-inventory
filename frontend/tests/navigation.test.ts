import assert from "node:assert/strict";
import { test } from "node:test";
import { matchAppRoute as parseRoute, routeContracts } from "../src/app/routing/routes.ts";

test("every declared route is matched completely, with fixed new routes before IDs", () => {
  for (const route of routeContracts) {
    const pathname = route.path.replace(
      /\{(?:item|warehouse)Id\}/,
      "9007199254740993",
    );
    assert.equal(parseRoute(pathname).name, route.name, pathname);
  }
  assert.deepEqual(parseRoute("/"), { name: "root", redirectTo: "/items" });
  assert.deepEqual(parseRoute("/items/new"), { name: "item-new" });
  assert.deepEqual(parseRoute("/warehouses/new"), { name: "warehouse-new" });
});

test("ID routes retain canonical integer text, including IDs beyond Number precision", () => {
  assert.deepEqual(parseRoute("/items/9007199254740993"), {
    name: "item-detail",
    itemId: "9007199254740993",
  });
  assert.deepEqual(parseRoute("/items/3/edit"), {
    name: "item-edit",
    itemId: "3",
  });
  assert.deepEqual(parseRoute("/warehouses/1"), {
    name: "warehouse-detail",
    warehouseId: "1",
  });
  assert.deepEqual(parseRoute("/warehouses/2/edit"), {
    name: "warehouse-edit",
    warehouseId: "2",
  });
});

test("malformed IDs become local invalid-ID routes without numeric coercion", () => {
  for (const rawId of [
    "abc",
    "0003",
    "-2",
    "1.5",
    "1e3",
    "%20",
    "%2B1",
    "%2F",
    "%ZZ",
    "%E0%A4%A",
  ]) {
    // React Router decodes an encoded slash in a matched parameter.
    const matchedId = rawId === "%2F" ? "/" : rawId;
    assert.deepEqual(parseRoute(`/items/${rawId}`), {
      name: "invalid-id",
      resource: "item",
      rawId: matchedId,
    });
    assert.deepEqual(parseRoute(`/warehouses/${rawId}/edit`), {
      name: "invalid-id",
      resource: "warehouse",
      rawId: matchedId,
    });
  }
});

test("router matching accepts trailing slashes and leaves unknown suffixes unmatched", () => {
  assert.deepEqual(parseRoute("/items///"), { name: "items" });
  assert.deepEqual(parseRoute("/warehouses/"), { name: "warehouses" });
  assert.deepEqual(parseRoute("/items/3/edit/"), {
    name: "item-edit",
    itemId: "3",
  });
  for (const pathname of [
    "/api/items",
    "/items-old",
    "/items//3",
    "/items/3/delete",
    "/items/3/edit/more",
    "/warehouses/abc/delete",
    "/shelves/1",
  ]) {
    assert.deepEqual(parseRoute(pathname), { name: "not-found", pathname });
  }
});
