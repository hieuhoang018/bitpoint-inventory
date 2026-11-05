import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { InventoryPageContainer } from "../../src/features/inventory/InventoryPageContainer";
import { demoItems, demoWarehouses } from "../../src/demo/fixtures";
import type { ItemView } from "../../src/shared/model";

afterEach(cleanup);
function view(entry: string, items: readonly ItemView[] = demoItems) {
  return (
    <MemoryRouter initialEntries={[entry]}>
      <InventoryPageContainer
        items={items}
        warehouses={demoWarehouses}
        getItemHref={(id) => `/items/${id}`}
      />
    </MemoryRouter>
  );
}
const select = (label: string, value: string | null) =>
  fireEvent.change(screen.getByLabelText(label), {
    target: { value: value === null ? "" : `value:${value}` },
  });

describe("connected inventory filters", () => {
  it("projects matching locations once per item and excludes cross-location false matches", () => {
    render(
      view("/items?warehouseId=1&shelfRow=A&shelfBay=03&shelfLocation=02"),
    );
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(table.textContent).toContain("2.500 kg");
    expect(table.textContent).not.toContain("rack-west");
    expect(
      screen.getByRole("link", {
        name: "View all locations for Cordless Drill",
      }),
    ).toBeTruthy();
    select("Warehouse", "2");
    expect(
      (screen.getByLabelText("Shelf row") as HTMLSelectElement).value,
    ).toBe("");
    expect(table.textContent).toContain("rack-west");
  });

  it("unknown selections produce zero results without deleting parent options", () => {
    render(
      view(
        "/items?warehouseId=1&shelfRow=B&shelfBay=03&shelfLocation=02&q=no-such-item",
      ),
    );
    expect(screen.getByText("No matching items")).toBeTruthy();
    const row = screen.getByLabelText("Shelf row") as HTMLSelectElement;
    expect(row.value).toBe("value:B");
    expect(
      within(row).getByRole("option", { name: "B — unavailable" }),
    ).toBeTruthy();
    expect(
      within(row).getByRole("option", { name: "A", exact: true }),
    ).toBeTruthy();
    expect(
      (screen.getByLabelText("Shelf bay") as HTMLSelectElement).value,
    ).toBe("value:03");
  });

  it("shows unresolved warehouse references and unknown IDs as active selectable options", () => {
    const rendered = render(view("/items?warehouseId=999"));
    expect(screen.getByRole("table").textContent).toContain("Fasteners");
    expect(
      screen.getByRole("option", {
        name: "Warehouse ID 999 — name unavailable",
      }),
    ).toBeTruthy();
    rendered.unmount();
    render(view("/items?warehouseId=404"));
    expect(screen.getByText("No matching items")).toBeTruthy();
    expect(
      (screen.getByLabelText("Warehouse") as HTMLSelectElement).value,
    ).toBe("value:404");
    fireEvent.click(
      screen.getByRole("button", { name: "Clear filters", exact: true }),
    );
    expect(screen.getByRole("table").textContent).toContain("Service kit");
  });

  it("keeps 03 and 3 distinct and permits exact empty/whitespace labels", () => {
    const item = demoItems[0];
    const exact = [
      {
        ...item,
        locations: [
          { ...item.locations[0], key: "empty", shelfRow: "", shelfBay: "03" },
          {
            ...item.locations[0],
            key: "spaced",
            shelfRow: " A ",
            shelfBay: "3",
          },
        ],
      },
    ];
    render(view("/items?warehouseId=1&shelfRow=&shelfBay=03", exact));
    expect(
      (screen.getByLabelText("Shelf row") as HTMLSelectElement).value,
    ).toBe("value:");
    expect(screen.getByRole("table").textContent).toContain(
      "Other locations available (1)",
    );
    select("Shelf row", " A ");
    expect(
      (screen.getByLabelText("Shelf row") as HTMLSelectElement).value,
    ).toBe("value: A ");
    expect(screen.getByRole("table").textContent).toContain('Row " A "');
    expect(
      (screen.getByLabelText("Shelf bay") as HTMLSelectElement).value,
    ).toBe("");
    expect(screen.getByRole("option", { name: "3", exact: true })).toBeTruthy();
  });

  it("recomputes results/options after local edits and deletes while preserving missing selected values", () => {
    const rendered = render(view("/items?warehouseId=1&shelfBay=3"));
    expect(screen.getByRole("table").textContent).toContain("Cordless Drill");
    rendered.rerender(
      view(
        "/items?warehouseId=1&shelfBay=3",
        demoItems.map((item) =>
          item.id === "123" ? { ...item, name: "Renamed drill" } : item,
        ),
      ),
    );
    expect(screen.getByRole("table").textContent).toContain("Renamed drill");
    rendered.rerender(
      view(
        "/items?warehouseId=1&shelfBay=3",
        demoItems.filter((item) => item.id !== "123"),
      ),
    );
    expect(screen.getByText("No matching items")).toBeTruthy();
    expect(
      (screen.getByLabelText("Shelf bay") as HTMLSelectElement).value,
    ).toBe("value:3");
    expect(
      screen.getByRole("option", { name: "3 — unavailable" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "03", exact: true }),
    ).toBeTruthy();
  });
});
