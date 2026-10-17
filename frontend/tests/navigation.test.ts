import assert from "node:assert/strict";
import { test } from "node:test";
import {
  normalizePathname,
  parseRoute,
} from "../src/app/routing/parseRoute.ts";
import { routeContracts } from "../src/app/routing/routes.ts";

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

test("ID routes retain exact integer text and safely decode their own segment", () => {
  assert.deepEqual(parseRoute("/items/9007199254740993"), {
    name: "item-detail",
    itemId: "9007199254740993",
  });
  assert.deepEqual(parseRoute("/items/0003/edit"), {
    name: "item-edit",
    itemId: "0003",
  });
  assert.deepEqual(parseRoute("/warehouses/%30%31"), {
    name: "warehouse-detail",
    warehouseId: "01",
  });
  assert.deepEqual(parseRoute("/warehouses/-2/edit"), {
    name: "warehouse-edit",
    warehouseId: "-2",
  });
});

test("malformed IDs become local invalid-ID routes without numeric coercion", () => {
  for (const rawId of [
    "abc",
    "1.5",
    "1e3",
    "%20",
    "%2B1",
    "%2F",
    "%ZZ",
    "%E0%A4%A",
  ]) {
    assert.deepEqual(parseRoute(`/items/${rawId}`), {
      name: "invalid-id",
      resource: "item",
      rawId,
    });
    assert.deepEqual(parseRoute(`/warehouses/${rawId}/edit`), {
      name: "invalid-id",
      resource: "warehouse",
      rawId,
    });
  }
});

test("normalization trims only trailing slashes and unknown suffixes remain unmatched", () => {
  assert.equal(normalizePathname("/"), "/");
  assert.equal(normalizePathname("/items///"), "/items");
  assert.equal(normalizePathname("/items//03/"), "/items//03");
  assert.equal(normalizePathname("/items/%30%33/"), "/items/%30%33");
  assert.deepEqual(parseRoute("/warehouses/"), { name: "warehouses" });
  assert.deepEqual(parseRoute("/items/03/edit/"), {
    name: "item-edit",
    itemId: "03",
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
