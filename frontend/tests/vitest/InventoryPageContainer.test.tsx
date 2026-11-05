import assert from "node:assert/strict";
import React from "react";
import { beforeEach, describe, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { InventoryPageContainer } from "../../src/features/inventory/InventoryPageContainer";
import { type InventoryPageProps } from "../../src/features/inventory/InventoryPage";
import { useInventorySearch } from "../../src/features/inventory/hooks/useInventorySearch";
import { buildFilterOptions } from "../../src/features/inventory/lib/buildFilterOptions";
import { selectItemsBySearch } from "../../src/features/inventory/lib/selectItemsBySearch";
import { selectItemsByLocationFilters } from "../../src/features/inventory/lib/selectItemsByLocationFilters";
import { sortInventoryItems } from "../../src/features/inventory/lib/sortInventoryItems";

//  npx vitest tests/InventoryPageContainer.test.tsx

vi.mock("../../src/features/inventory/hooks/useInventorySearch");
vi.mock("../../src/features/inventory/lib/buildFilterOptions");
vi.mock("../../src/features/inventory/lib/selectItemsBySearch");
vi.mock("../../src/features/inventory/lib/selectItemsByLocationFilters");
vi.mock("../../src/features/inventory/lib/sortInventoryItems");

let inventoryPageProps: InventoryPageProps | undefined;

const successStatus: NonNullable<InventoryPageProps["status"]> = {
  kind: "success"
};

type FilterOptions = ReturnType<typeof buildFilterOptions>;

vi.mock("../../src/features/inventory/InventoryPage", () => ({
  InventoryPage: (props: InventoryPageProps) => {
    inventoryPageProps = props;
    return <div>InventoryPage</div>;
  },
}));

const mockUseInventorySearch = vi.mocked(useInventorySearch);
const mockBuildFilterOptions = vi.mocked(buildFilterOptions);
const mockSelectItemsBySearch = vi.mocked(selectItemsBySearch);
const mockSelectItemsByLocationFilters = vi.mocked(
  selectItemsByLocationFilters,
);
const mockSortInventoryItems = vi.mocked(sortInventoryItems);

const defaultSearchState = {
  keyword: "",
  query: "",
  mode: "all" as const,
  warehouseId: null,
  shelfRow: null,
  sort: "name-asc" as const,

  setKeyword: vi.fn(),
  setMode: vi.fn(),
  setWarehouseId: vi.fn(),
  setShelfRow: vi.fn(),
  setSort: vi.fn(),

  handleClear: vi.fn(),
  handleClearInput: vi.fn(),
  handleClearSearch: vi.fn(),
  handleCommit: vi.fn(),
  handleClearFilters: vi.fn(),
  handleClearAll: vi.fn()
};

beforeEach(() => {
  vi.clearAllMocks();

  inventoryPageProps = undefined;

  mockUseInventorySearch.mockReturnValue(defaultSearchState);

  mockBuildFilterOptions.mockReturnValue({
    warehouseId: [],
    shelfRow: [],
    shelfBay: [],
    shelfLocation: []
  });

  mockSelectItemsBySearch.mockImplementation(
    (items) => items,
  );

  mockSelectItemsByLocationFilters.mockImplementation(
    (items) => items,
  );

  mockSortInventoryItems.mockImplementation(
    (items) => items,
  );
});

describe("InventoryPageContainer", () => {
  it("passes sorted items to InventoryPage", () => {
    const sortedItems = [
      { id: "sorted-item" },
    ];

    mockSortInventoryItems.mockReturnValue(
      sortedItems
    );

    render(
      <InventoryPageContainer
        items={[]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    assert.deepEqual(
      inventoryPageProps!.items,
      sortedItems,
    );
  });

  it("creates active warehouse filter", () => {
    mockUseInventorySearch.mockReturnValue({
      ...defaultSearchState,
      warehouseId: "1",
    });

    render(
      <InventoryPageContainer
        items={[]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    assert.deepEqual(
      inventoryPageProps!.search!.filters,
      [
        {
          label: "Warehouse",
          value: "1",
        },
      ],
    );
  });

  it("creates active warehouse and shelf row filters", () => {
    mockUseInventorySearch.mockReturnValue({
      ...defaultSearchState,
      warehouseId: "1",
      shelfRow: "A",
    });

    render(
      <InventoryPageContainer
        items={[]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    assert.deepEqual(
      inventoryPageProps!.search!.filters,
      [
        {
          label: "Warehouse",
          value: "1",
        },
        {
          label: "Shelf row",
          value: "A",
        },
      ],
    );
  });

  it("hides shelf rows when no warehouse is selected", () => {
    mockBuildFilterOptions.mockReturnValue({
      warehouseId: [],
      shelfRow: [
        {
          value: "A",
          label: "A",
          unavailable: false
        },
      ],
      shelfBay: [],
      shelfLocation: [],
    } as FilterOptions);

    render(
      <InventoryPageContainer
        items={[]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    const controls = inventoryPageProps!.search!.controls;

    const controlRender = render(controls);

    const selects =
      controlRender.container.querySelectorAll(
        "select",
      );

    const shelfRowSelect = selects[2];

    assert.equal(
      shelfRowSelect.children.length,
      1,
    );
  });

  it("shows shelf rows when warehouse is selected", () => {
    mockUseInventorySearch.mockReturnValue({
      ...defaultSearchState,
      warehouseId: "1",
    });

    mockBuildFilterOptions.mockReturnValue({
      warehouseId: [],
      shelfRow: [
        {
          value: "A",
          label: "A",
          unavailable: false
        },
        {
          value: "B",
          label: "B",
          unavailable: false
        },
      ],
      shelfBay: [],
      shelfLocation: []
    } as FilterOptions);

    render(
      <InventoryPageContainer
        items={[]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    const controls = inventoryPageProps!.search!.controls;

    const controlRender = render(controls);

    const selects =
      controlRender.container.querySelectorAll(
        "select",
      );

    const shelfRowSelect = selects[2];

    assert.equal(
      shelfRowSelect.children.length,
      3,
    );
  });

  it("calls search, filter and sort pipeline", () => {
    render(
      <InventoryPageContainer
        items={[{ id: "1" }]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    assert.equal(
      mockSelectItemsBySearch.mock.calls.length,
      1,
    );

    assert.equal(
      mockSelectItemsByLocationFilters.mock.calls.length,
      1,
    );

    assert.equal(
      mockSortInventoryItems.mock.calls.length,
      1,
    );
  });

  it("passes all items to InventoryPage", () => {
    const items = [
      { id: "1" },
      { id: "2" },
    ];

    render(
      <InventoryPageContainer
        items={items}
        warehouses={[]}
        status={successStatus}
      />,
    );

    assert.deepEqual(
      inventoryPageProps!.allItems,
      items,
    );
  });
});