import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ItemCreateModal } from "../../src/features/inventory/ItemCreateModal";
import { fixtureWarehouses } from "../fixtures/inventoryViews";
import { buildItemCreatePayload } from "../../src/features/inventory/lib/itemCreateForm";

// jsdom does not implement the native dialog methods.
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = false;
    },
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
afterEach(cleanup);

function mountForm(warehouses = fixtureWarehouses) {
  const onSave = vi.fn();
  const onSaved = vi.fn();
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <ItemCreateModal
          catalogs={{
            manufacturers: [{ id: "1", name: "Maker" }],
            deviceTypes: [{ id: "2", name: "Laptop" }],
          }}
          warehouses={warehouses}
          items={[]}
          onSave={onSave}
          onSaved={onSaved}
          onCancel={() => {}}
        />
      ),
    },
  ]);
  render(<RouterProvider router={router} />);
  return { onSave, onSaved };
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

it("saves a name-only item when there are no warehouses", async () => {
  const { onSave, onSaved } = mountForm([]);
  fill("Item name (required)", "New item");
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));

  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(buildItemCreatePayload(onSave.mock.calls[0][0])).toEqual({
    name: "New item",
    nicknames: [],
    locations: [],
  });
});

it("collects both required serial metadata fields and keeps the draft after validation fails", async () => {
  const { onSave } = mountForm();
  fill("Item name (required)", "Laptop");
  fill("Serial number", "SN-001");
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));

  await waitFor(() => {
    expect(
      screen.getByLabelText("Manufacturer").getAttribute("aria-invalid"),
    ).toBe("true");
    expect(
      screen.getByLabelText("Device type").getAttribute("aria-invalid"),
    ).toBe("true");
  });
  expect(onSave).not.toHaveBeenCalled();
  fill("Manufacturer", "1");
  fill("Device type", "2");
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));

  await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
  expect(buildItemCreatePayload(onSave.mock.calls[0][0])).toMatchObject({
    name: "Laptop",
    serialNumber: "SN-001",
    manufacturerId: 1,
    deviceTypeId: 2,
  });
});

it("requires complete added locations and allows removing the last location", async () => {
  const { onSave } = mountForm();
  fill("Item name (required)", "New item");
  fireEvent.click(screen.getByRole("button", { name: "+ Add location" }));
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));

  await waitFor(() => {
    for (const label of [
      "Warehouse",
      "Shelf row",
      "Shelf bay",
      "Shelf location",
    ]) {
      expect(
        screen
          .getByLabelText(`${label} (required)`)
          .getAttribute("aria-invalid"),
      ).toBe("true");
    }
  });
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Remove location 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));

  await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
  expect(onSave.mock.calls[0][0].locations).toEqual([]);
});

it("shows warehouse names and physical locations while submitting their internal IDs", () => {
  mountForm();
  fireEvent.click(screen.getByRole("button", { name: "+ Add location" }));
  const option = screen.getByRole("option", {
    name: "Main Warehouse · Helsinki",
  }) as HTMLOptionElement;
  expect(option.value).toBe("1");
  expect(screen.queryByText(/Warehouse ID/)).toBeNull();
});

it("keeps the entered location quantity when switching between one and multiple copies", async () => {
  const { onSave } = mountForm();
  fill("Item name (required)", "Cable");
  fireEvent.click(screen.getByRole("button", { name: "+ Add location" }));
  fill("Warehouse (required)", "1");
  fill("Shelf row (required)", "A");
  fill("Shelf bay (required)", "3");
  fill("Shelf location (required)", "2");
  fill("Quantity (optional)", "5");
  fill("Number of copies", "3");
  fireEvent.click(screen.getByRole("button", { name: "Save copies" }));

  const quantity = screen.getByLabelText<HTMLInputElement>(
    "Quantity (optional)",
  );
  await waitFor(() =>
    expect(quantity.getAttribute("aria-invalid")).toBe("true"),
  );
  expect(onSave).not.toHaveBeenCalled();
  fill("Number of copies", "1");
  await waitFor(() =>
    expect(quantity.hasAttribute("aria-invalid")).toBe(false),
  );
  expect(quantity.value).toBe("5");
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));
  await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
  expect(
    buildItemCreatePayload(onSave.mock.calls[0][0]).locations[0].quantity,
  ).toBe(5);
});
