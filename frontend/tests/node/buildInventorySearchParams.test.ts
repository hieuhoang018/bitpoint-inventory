import assert from "node:assert/strict";
import { test } from "node:test";

import { buildInventorySearchParams } from
  "../../src/features/inventory/hooks/buildInventorySearchParams.ts";

test("returns empty params for default state", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: null,
    shelfRow: null,
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "");
});

test("includes q when present", () => {
  const params = buildInventorySearchParams({
    q: "Cable",
    warehouseId: null,
    shelfRow: null,
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "q=Cable");
});

test("includes non-default searchMode", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: null,
    shelfRow: null,
    searchMode: "name",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "searchMode=name");
});

test("includes non-default sort", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: null,
    shelfRow: null,
    searchMode: "all",
    sort: "name-desc",
  });

  assert.equal(params.toString(), "sort=name-desc");
});

test("includes warehouseId", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: "1",
    shelfRow: null,
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "warehouseId=1");
});

test("includes shelfRow when warehouseId exists", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: "1",
    shelfRow: "A",
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(
    params.toString(),
    "warehouseId=1&shelfRow=A",
  );
});

test("ignores shelfRow when warehouseId is null", () => {
  const params = buildInventorySearchParams({
    q: "",
    warehouseId: null,
    shelfRow: "A",
    searchMode: "all",
    sort: "name-asc",
  });

  assert.equal(params.toString(), "");
});

test("includes all non-default values", () => {
  const params = buildInventorySearchParams({
    q: "Cable",
    warehouseId: "1",
    shelfRow: "A",
    searchMode: "name",
    sort: "name-desc",
  });

  assert.equal(params.get("q"), "Cable");
    assert.equal(params.get("searchMode"), "name");
    assert.equal(params.get("sort"), "name-desc");
    assert.equal(params.get("warehouseId"), "1");
    assert.equal(params.get("shelfRow"), "A");
});