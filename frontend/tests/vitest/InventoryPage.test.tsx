import assert from "node:assert/strict";
import React from "react";
import { beforeEach, describe, it, vi } from "vitest";
import { render } from "@testing-library/react";

import { InventoryPage } from "../../src/features/inventory/InventoryPage";

let pageHeaderProps: any;
let summaryProps: any;
let resultsProps: any;

vi.mock("../../src/shared/ui", () => ({
  PageHeader: (props: any) => {
    pageHeaderProps = props;
    return <div>PageHeader</div>;
  },
  showsCollection: vi.fn(() => true),
}));

vi.mock(
  "../../src/features/inventory/components/InventorySummary",
  () => ({
    InventorySummary: (props: any) => {
      summaryProps = props;
      return <div>InventorySummary</div>;
    },
  }),
);

vi.mock(
  "../../src/features/inventory/components/InventoryResults",
  () => ({
    InventoryResults: (props: any) => {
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
        status={{ kind: "success" } as any}
      />,
    );

    assert.equal(pageHeaderProps.title, "All items");
    assert.equal(
      pageHeaderProps.description,
      "Find what you need and every recorded storage location.",
    );
  });

  it("uses allItems count when available", () => {
    render(
      <InventoryPage
        items={[{ id: "1" }] as any}
        allItems={[
          { id: "1" },
          { id: "2" },
          { id: "3" },
        ] as any}
        warehouses={[]}
        status={{ kind: "success" } as any}
      />,
    );

    assert.equal(summaryProps.itemCount, 3);
  });

  it("passes warehouse count", () => {
    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[
          { id: "1" },
          { id: "2" },
        ] as any}
        status={{ kind: "success" } as any}
      />,
    );

    assert.equal(summaryProps.warehouseCount, 2);
  });

  it("passes null warehouse count when warehouses are undefined", () => {
    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={undefined}
        status={{ kind: "success" } as any}
      />,
    );

    assert.equal(summaryProps.warehouseCount, null);
  });

  it("passes InventoryResults props through", () => {
    const items = [{ id: "1" }];
    const allItems = [{ id: "1" }, { id: "2" }];
    const warehouses = [{ id: "w1" }];

    const search = {
      query: "",
      modeLabel: "all",
      filters: [],
    };

    render(
      <InventoryPage
        items={items as any}
        allItems={allItems as any}
        warehouses={warehouses as any}
        status={{ kind: "success" } as any}
        search={search as any}
      />,
    );

    assert.strictEqual(resultsProps.items, items);
    assert.strictEqual(resultsProps.allItems, allItems);
    assert.strictEqual(resultsProps.warehouses, warehouses);
    assert.strictEqual(resultsProps.search, search);
  });

  it("passes actions to PageHeader", () => {
    const actions = <button>Action</button>;

    render(
      <InventoryPage
        items={[]}
        allItems={[]}
        warehouses={[]}
        status={{ kind: "success" } as any}
        actions={actions}
      />,
    );

    assert.strictEqual(
      pageHeaderProps.actions,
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
        status={{ kind: "success" } as any}
        actions={actions}
      />,
    );

    assert.strictEqual(
      resultsProps.emptyActions,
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
        status={{ kind: "success" } as any}
        actions={actions}
        emptyActions={emptyActions}
      />,
    );

    assert.strictEqual(
      resultsProps.emptyActions,
      emptyActions,
    );
  });
});