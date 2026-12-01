import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { WarehouseCard } from "../../src/features/warehouses/components/WarehouseCard";
import { InventoryResultsFixture } from "../fixtures/InventoryResultsFixture";
import { fixtureItems, fixtureWarehouses } from "../fixtures/inventoryViews";

afterEach(cleanup);

describe("warehouse labels", () => {
  it("shows warehouse name/location while keeping its ID only in navigation", () => {
    render(
      <MemoryRouter>
        <ul>
          <WarehouseCard
            warehouse={fixtureWarehouses[0]}
            counts={null}
            editHref="/warehouses/1/edit"
          />
        </ul>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Main Warehouse" }),
    ).toBeTruthy();
    expect(screen.getByText("Helsinki")).toBeTruthy();
    expect(screen.queryByText(/Warehouse ID/)).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Edit Main Warehouse" })
        .getAttribute("href"),
    ).toBe("/warehouses/1/edit");
  });

  it("keeps unknown references filterable without displaying their IDs", () => {
    const view = render(
      <MemoryRouter initialEntries={["/items?warehouseId=999"]}>
        <InventoryResultsFixture items={fixtureItems} warehouses={fixtureWarehouses} />
      </MemoryRouter>,
    );
    expect(view.container.textContent).not.toMatch(/Warehouse ID/);
    const option = screen.getByRole("option", {
      name: "Warehouse name unavailable",
    }) as HTMLOptionElement;
    expect(option.value).toBe("value:999");
    expect(option.selected).toBe(true);
    expect(
      screen.getByRole("option", { name: "Main Warehouse · Helsinki" }),
    ).toBeTruthy();
    expect(
      screen.getAllByText("Warehouse name unavailable").length,
    ).toBeGreaterThan(1);
    expect(screen.getByRole("table")).toBeTruthy();
  });

  it("shows physical location without IDs in scoped inventory headings", () => {
    const view = render(
      <MemoryRouter>
        <InventoryResultsFixture
          items={fixtureItems}
          warehouses={fixtureWarehouses}
          warehouseScope={{
            id: "1",
            name: "Main Warehouse",
            location: "Helsinki",
          }}
        />
      </MemoryRouter>,
    );
    expect(view.container.textContent).not.toMatch(/Warehouse ID/);
    expect(
      screen.getByRole("heading", { level: 1, name: "Main Warehouse" }),
    ).toBeTruthy();
    expect(screen.getByText("Helsinki")).toBeTruthy();
  });
});
