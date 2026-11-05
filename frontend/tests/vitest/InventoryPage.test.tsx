import assert from "node:assert/strict";
import React from "react";
import { beforeEach, describe, it, vi } from "vitest";
import { render } from "@testing-library/react";

import { InventoryPage, type InventoryPageProps } from "../../src/features/inventory/InventoryPage";
import type { InventoryResultsProps } from "../../src/features/inventory/components/InventoryResults";

type SummaryProps = { 
  itemCount: number | null;
  warehouseCount: number | null;
}

type MockPageHeaderProps = {
  title: string;
  description: string;
  actions?: React.ReactNode;
}

let summaryProps: SummaryProps | undefined;
let pageHeaderProps: MockPageHeaderProps | undefined;
let resultsProps: InventoryResultsProps | undefined;

const successStatus: NonNullable<InventoryPageProps["status"]> = {
  kind: "success"
};

const search: NonNullable<InventoryPageProps["search"]> = {
  query: "",
  modeLabel: "all",
  filters: [],
  controls: null,
  searchInputId: "search",
  sort: "name-asc",
  onSortChange: () => {},
  onReset: () => {},
};

vi.mock("../../src/shared/ui", () => ({
  PageHeader: (props: MockPageHeaderProps) => {
    pageHeaderProps = props;
    return <div>PageHeader</div>;
  },
  showsCollection: vi.fn(() => true),
}));

vi.mock(
  "../../src/features/inventory/components/InventorySummary",
  () => ({
    InventorySummary: (props: SummaryProps) => {
      summaryProps = props;
      return <div>InventorySummary</div>;
    },
  }),
);

vi.mock(
  "../../src/features/inventory/components/InventoryResults",
  () => ({
    InventoryResults: (props: InventoryResultsProps) => {
      resultsProps = props;
      return <div>InventoryResults</div>;
    },
  }),
);

beforeEach(() => {
  pageHeaderProps = undefined;
  summaryProps = undefined;
  resultsProps = undefined;
});

describe("InventoryPage", () => {
  it("renders page header", () => {
    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[]}
        status={successStatus}
      />,
    );

    assert.equal(pageHeaderProps!.title, "All items");
    assert.equal(pageHeaderProps!.description,
      "Find what you need and every recorded storage location."
    );
  });

  it("uses allItems count when available", () => {
    render(
      <InventoryPage
        items={[{ id: "1" }] as InventoryResultsProps["items"]}
        allItems={[
          { id: "1" },
          { id: "2" },
          { id: "3" },
        ] as InventoryResultsProps["items"]}
        warehouses={[]}
        status={successStatus}
      />,
    );



    assert.equal(summaryProps!.itemCount, 3);
  });

  it("passes warehouse count", () => {
    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[
          { id: "1" },
          { id: "2" },
        ] as NonNullable<InventoryPageProps["warehouses"]>}
        status={successStatus}
      />,
    );

    assert.equal(summaryProps!.warehouseCount, 2);
  });

  it("passes null warehouse count when warehouses are undefined", () => {
    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={undefined}
        status={successStatus}
      />,
    );

    assert.equal(summaryProps!.warehouseCount, null);
  });

  it("passes InventoryResults props through", () => {
    const items = [{ id: "1" }];
    const allItems = [{ id: "1" }, { id: "2" }];
    const warehouses = [{ id: "w1" }];

    render(
      <InventoryPage
        items={items}
        allItems={allItems}
        warehouses={warehouses}
        status={successStatus}
        search={search}
      />,
    );

    assert.strictEqual(resultsProps!.items, items);
    assert.strictEqual(resultsProps!.allItems, allItems);
    assert.strictEqual(resultsProps!.warehouses, warehouses);
    assert.strictEqual(resultsProps!.search, search);
  });

  it("passes actions to PageHeader", () => {
    const actions = <button>Action</button>;

    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[]}
        status={successStatus}
        actions={actions}
      />,
    );

    assert.strictEqual(
      pageHeaderProps!.actions,
      actions,
    );
  });

  it("defaults emptyActions to actions", () => {
    const actions = <button>Action</button>;

    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[]}
        status={successStatus}
        actions={actions}
      />,
    );

    assert.strictEqual(
      resultsProps!.emptyActions,
      actions,
    );
  });

  it("uses explicit emptyActions when provided", () => {
    const actions = <button>Action</button>;
    const emptyActions = <button>Empty</button>;

    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[]}
        status={successStatus}
        actions={actions}
        emptyActions={emptyActions}
      />,
    );

    assert.strictEqual(
      resultsProps!.emptyActions,
      emptyActions,
    );
  });
});