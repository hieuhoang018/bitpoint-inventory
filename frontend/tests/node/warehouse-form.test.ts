import assert from "node:assert/strict";
import { test } from "node:test";
import { warehouseCreateSchema } from "../../src/shared/utils/schemas/warehouse.schema.ts";
import { buildWarehousePatch } from "../../src/shared/lib/patch.ts";

test("warehouse forms require both descriptions, allow duplicate names and patch changed fields only", () => {
  assert.deepEqual(
    warehouseCreateSchema.parse({
      name: " Main Warehouse ",
      location: " Workshop ",
    }),
    { name: "Main Warehouse", location: "Workshop" },
  );
  assert.equal(
    warehouseCreateSchema.safeParse({ name: " ", location: "here" }).success,
    false,
  );
  assert.equal(
    warehouseCreateSchema.safeParse({ name: "here", location: " " }).success,
    false,
  );
  const baseline = {
    id: "1",
    name: "Main Warehouse",
    location: "Helsinki",
    itemCount: 152,
  };
  assert.deepEqual(
    buildWarehousePatch(
      { name: " Renamed ", location: " Helsinki " },
      baseline,
    ),
    { name: "Renamed" },
  );
  assert.throws(
    () =>
      buildWarehousePatch(
        { name: " Main Warehouse ", location: "Helsinki" },
        baseline,
      ),
    /no changes/i,
  );
});
