import assert from "node:assert/strict";
import { beforeEach, describe, it, vi } from "vitest";

import { selectItemsByLocationFilters } from
  "../../src/features/inventory/lib/selectItemsByLocationFilters";

import { selectMatchingLocations } from
  "../../src/features/inventory/lib/selectMatchingLocations";

vi.mock(
  "../../src/features/inventory/lib/selectMatchingLocations",
);

const mockSelectMatchingLocations =
  vi.mocked(selectMatchingLocations);

describe("selectItemsByLocationFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns original items when no filters are active", () => {
    const items = [
      {
        id: "1",
        locations: [{ id: "loc1" }],
      },
    ] as any;

    const result = selectItemsByLocationFilters(
      items,
      {
        warehouseId: null,
        shelfRow: null,
        shelfBay: null,
        shelfLocation: null,
      },
    );

    assert.strictEqual(result, items);
    assert.equal(
      mockSelectMatchingLocations.mock.calls.length,
      0,
    );
  });

  it("passes locations and filters to selectMatchingLocations", () => {
    const locations = [{ id: "loc1" }];

    const items = [
      {
        id: "1",
        locations,
      },
    ] as any;

    const filters = {
      warehouseId: "1",
      shelfRow: null,
      shelfBay: null,
      shelfLocation: null,
    };

    mockSelectMatchingLocations.mockReturnValue(
      locations as any,
    );

    selectItemsByLocationFilters(
      items,
      filters,
    );

    assert.equal(
      mockSelectMatchingLocations.mock.calls.length,
      1,
    );

    assert.deepEqual(
      mockSelectMatchingLocations.mock.calls[0][0],
      locations,
    );

    assert.deepEqual(
      mockSelectMatchingLocations.mock.calls[0][1],
      filters,
    );
  });

  it("replaces item locations with matching locations", () => {
    const matchedLocations = [
      { id: "loc1" },
    ];

    mockSelectMatchingLocations.mockReturnValue(
      matchedLocations as any,
    );

    const result =
      selectItemsByLocationFilters(
        [
          {
            id: "1",
            locations: [
              { id: "loc1" },
              { id: "loc2" },
            ],
          },
        ] as any,
        {
          warehouseId: "1",
          shelfRow: null,
          shelfBay: null,
          shelfLocation: null,
        },
      );

    assert.deepEqual(
      result[0].locations,
      matchedLocations,
    );
  });

  it("removes items with no matching locations", () => {
    mockSelectMatchingLocations.mockReturnValue([]);

    const result =
      selectItemsByLocationFilters(
        [
          {
            id: "1",
            locations: [{ id: "loc1" }],
          },
        ] as any,
        {
          warehouseId: "1",
          shelfRow: null,
          shelfBay: null,
          shelfLocation: null,
        },
      );

    assert.equal(result.length, 0);
  });

  it("keeps only items that have matching locations", () => {
    mockSelectMatchingLocations
      .mockReturnValueOnce([{ id: "loc1" }] as any)
      .mockReturnValueOnce([]);

    const result =
      selectItemsByLocationFilters(
        [
          {
            id: "1",
            locations: [{ id: "loc1" }],
          },
          {
            id: "2",
            locations: [{ id: "loc2" }],
          },
        ] as any,
        {
          warehouseId: "1",
          shelfRow: null,
          shelfBay: null,
          shelfLocation: null,
        },
      );

    assert.equal(result.length, 1);
    assert.equal(result[0].id, "1");
  });
});