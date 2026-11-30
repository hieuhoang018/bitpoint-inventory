import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { fixtureItems, fixtureWarehouses } from "../fixtures/inventoryViews";
import { ItemEditForm } from "../../src/features/inventory/components/ItemEditForm";

afterEach(cleanup);

it("saves edited nicknames and a location quantity from the live edit form", async () => {
  const item = {
    ...fixtureItems[0],
    locations: fixtureItems[0].locations.map((location, index) => ({
      ...location,
      id: String(index + 1),
    })),
  };
  const onSave = vi.fn(async () => {});
  const onSaved = vi.fn();
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <ItemEditForm
          item={item}
          warehouses={fixtureWarehouses}
          overlay={false}
          onSave={onSave}
          onSaved={onSaved}
          onCancel={() => {}}
          onClose={() => {}}
        />
      ),
    },
  ]);
  render(<RouterProvider router={router} />);

  fireEvent.change(screen.getByRole("textbox", { name: "Nickname 1" }), {
    target: { value: "  Cordless tool  " },
  });
  fireEvent.click(screen.getByRole("button", { name: "Remove nickname 2" }));
  fireEvent.click(screen.getByRole("button", { name: "+ Add nickname" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nickname 2" }), {
    target: { value: "Impact driver" },
  });
  fireEvent.change(screen.getAllByRole("textbox", { name: /^Quantity/ })[0], {
    target: { value: "8" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(onSave.mock.calls[0][0]).toEqual({
    nicknames: ["Cordless tool", "Impact driver"],
    locations: { [item.locations[0].id!]: { quantity: 8 } },
  });
});
