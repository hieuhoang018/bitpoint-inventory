import { expect, it } from "vitest";
import {
  buildLiveItemCreatePayload,
  buildLiveItemPatch,
  resolveItemCatalogIds,
} from "../../src/features/inventory/lib/itemCatalogPayload";
import { fixtureItems } from "../fixtures/inventoryViews";
const catalogs = {
  manufacturers: [{ id: "1", name: "Maker" }],
  deviceTypes: [{ id: "2", name: "Type" }],
};
const values = {
  name: "Device",
  copies: 1,
  barcode: null,
  serialNumber: null,
  manufacturerId: "1",
  deviceTypeId: "2",
  price: null,
  unit: null,
  nicknames: [],
  locations: [],
};
it("creates with numeric IDs instead of labels and omits unset optionals", () => {
  expect(buildLiveItemCreatePayload(values, catalogs)).toMatchObject({
    manufacturerId: 1,
    deviceTypeId: 2,
  });
  expect(
    buildLiveItemCreatePayload(
      { ...values, manufacturerId: null, deviceTypeId: null },
      catalogs,
    ),
  ).not.toHaveProperty("manufacturerId");
  expect(buildLiveItemCreatePayload(values, catalogs)).not.toHaveProperty(
    "manufacturer",
  );
});
it("does not round IDs or submit missing catalog records", () => {
  expect(() =>
    buildLiveItemCreatePayload(
      { ...values, manufacturerId: "9007199254740993" },
      {
        ...catalogs,
        manufacturers: [{ id: "9007199254740993", name: "Huge" }],
      },
    ),
  ).toThrow();
  expect(() =>
    buildLiveItemCreatePayload({ ...values, manufacturerId: "99" }, catalogs),
  ).toThrow();
});
it("enforces serial prerequisites and the one-location rule", () => {
  expect(() =>
    buildLiveItemCreatePayload(
      { ...values, serialNumber: "SN", deviceTypeId: null },
      catalogs,
    ),
  ).toThrow();
  const location = {
    warehouseId: "1",
    shelfRow: "A",
    shelfBay: "01",
    shelfLocation: "02",
    quantity: null,
  };
  expect(() =>
    buildLiveItemCreatePayload(
      {
        ...values,
        serialNumber: "SN",
        locations: [location, { ...location, shelfRow: "B" }],
      },
      catalogs,
    ),
  ).toThrow();
});
it("resolves names only by an exact unique match and preserves supplied IDs", () => {
  expect(
    resolveItemCatalogIds(
      { ...fixtureItems[0], manufacturer: "Maker", deviceType: "Type" },
      catalogs,
    ),
  ).toMatchObject({ manufacturerId: "1", deviceTypeId: "2" });
  expect(
    resolveItemCatalogIds({ ...fixtureItems[0], manufacturer: "maker" }, catalogs)
      .manufacturerId,
  ).toBeNull();
  expect(
    resolveItemCatalogIds(
      { ...fixtureItems[0], manufacturer: "Maker" },
      {
        ...catalogs,
        manufacturers: [
          { id: "1", name: "Maker" },
          { id: "3", name: "Maker" },
        ],
      },
    ).manufacturerId,
  ).toBeNull();
});
it("patches only changed IDs, clears with null, and preserves unresolved metadata", () => {
  const baseline = {
    ...fixtureItems[0],
    serialNumber: null,
    manufacturerId: "1",
    deviceTypeId: "2",
  };
  expect(
    buildLiveItemPatch({ manufacturerId: null }, baseline, catalogs),
  ).toEqual({ manufacturerId: null });
  expect(
    buildLiveItemPatch({ manufacturerId: "1" }, baseline, catalogs),
  ).toEqual({});
  expect(
    buildLiveItemPatch(
      { name: "Renamed" },
      { ...baseline, manufacturerId: null, manufacturer: "Unresolved" },
      catalogs,
    ),
  ).toEqual({ name: "Renamed" });
  expect(() =>
    buildLiveItemPatch(
      { manufacturerId: null },
      { ...baseline, serialNumber: "SN" },
      catalogs,
    ),
  ).toThrow();
});

it("includes edited nicknames and non-empty location patches in a live PATCH", () => {
  const baseline = { ...fixtureItems[0], nicknames: ["Old name"] };
  const locations = { "17": { quantity: 4 } };

  expect(
    buildLiveItemPatch(
      { nicknames: ["New name"], locations },
      baseline,
      catalogs,
    ),
  ).toEqual({ nicknames: ["New name"], locations });
});

it("never includes read-only collections or UI-only fields in a live PATCH", () => {
  const baseline = {
    ...fixtureItems[0],
    serialNumber: null,
    manufacturerId: "1",
    deviceTypeId: "2",
  };
  expect(
    buildLiveItemPatch(
      {
        name: "Renamed",
        ...{
          locations: [],
          images: [],
          id: "different",
          manufacturer: "Label",
        },
      },
      baseline,
      catalogs,
    ),
  ).toEqual({ name: "Renamed" });
});
