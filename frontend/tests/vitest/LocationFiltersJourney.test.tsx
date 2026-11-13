import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import App from "../../src/app/App";
import { DemoInventoryProvider } from "../../src/demo/DemoInventoryProvider";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

let queryClient: QueryClient;

// jsdom has no native dialog implementation; native focus/Escape require separate
// browser acceptance. These shims expose modal content for route assertions.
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
beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.restoreAllMocks();
});

function setup(entry: string) {
  const router = createMemoryRouter([{ path: "*", element: <App /> }], {
    initialEntries: [entry],
  });

  render(
    <QueryClientProvider client={queryClient}>
      <DemoInventoryProvider>
        <RouterProvider router={router} />
      </DemoInventoryProvider>
    </QueryClientProvider>,
  );

  return router;
}
describe("all-items and detail filter journeys", () => {
  it("resets all-items filters without changing preferences and supports Back/Forward", async () => {
    const router = setup(
      "/items?warehouseId=1&shelfRow=B&sort=name-desc&view=grid&custom=keep",
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "All items",
    );
    expect(screen.getByText("No matching items")).toBeTruthy();
    const warehouse = screen.getByLabelText("Warehouse") as HTMLSelectElement;
    expect(warehouse.disabled).toBe(false);
    expect(warehouse.value).toBe("value:1");
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Clear search and filters",
      })[0],
    );
    await waitFor(() =>
      expect(router.state.location.search).not.toContain("shelfRow"),
    );
    expect(router.state.location.pathname).toBe("/items");
    const params = new URLSearchParams(router.state.location.search);
    expect(params.has("warehouseId")).toBe(false);
    expect(params.get("view")).toBe("grid");
    expect(params.get("sort")).toBe("name-desc");
    expect(params.get("custom")).toBe("keep");
    expect(screen.getByRole("table").textContent).toContain("rack-west");
    expect(document.activeElement).toBe(
      screen.getByLabelText("Search text input"),
    );
    await act(async () => {
      await router.navigate(-1);
    });
    expect(screen.getByText("No matching items")).toBeTruthy();
    expect(
      (screen.getByLabelText("Shelf row") as HTMLSelectElement).value,
    ).toBe("value:B");
    await act(async () => {
      await router.navigate(1);
    });
    expect(screen.getByRole("table")).toBeTruthy();
  });

  it("opens all detail locations and restores the exact all-items origin and focus", async () => {
    const router = setup(
      "/items?warehouseId=1&shelfRow=A&shelfBay=03&shelfLocation=02&sort=name-desc",
    );
    const origin =
      router.state.location.pathname + router.state.location.search;
    const link = screen.getByRole("link", {
      name: "View all locations for Cordless Drill",
    });
    fireEvent.click(link);
    const dialog = await screen.findByRole("dialog", {
      name: "Cordless Drill",
    });
    expect(
      within(dialog).getByRole("heading", { name: "All storage locations" }),
    ).toBeTruthy();
    expect(dialog.textContent).toContain("rack-west");
    expect(dialog.textContent).toContain("BIN-A");
    expect(
      within(
        within(dialog).getByRole("region", { name: "All storage locations" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(router.state.location.pathname + router.state.location.search).toBe(
      origin,
    );
    expect(document.activeElement?.id).toBe("item-other-locations-link-123");
  });

  it("keeps filter focus on query navigation and projects zero quantities correctly", async () => {
    const router = setup("/items?warehouseId=1&shelfRow=A");
    const bay = screen.getByLabelText("Shelf bay") as HTMLSelectElement;
    bay.focus();
    fireEvent.change(bay, { target: { value: "value:3" } });
    await waitFor(() =>
      expect(router.state.location.search).toContain("shelfBay=3"),
    );
    expect(document.activeElement).toBe(bay);
    expect(screen.getByRole("table").textContent).toContain("0 pieces");
    expect(screen.getByRole("table").textContent).not.toContain("Cable reel");
  });

  it("keeps warehouse creation and editing without warehouse inventory links", async () => {
    const router = setup("/warehouses");
    expect(
      screen.queryByRole("link", { name: /Browse inventory in/ }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("link", { name: "Edit Main Warehouse" }),
    );
    const editDialog = await screen.findByRole("dialog", {
      name: "Edit warehouse",
    });
    expect(router.state.location.pathname).toBe("/warehouses/1/edit");
    fireEvent.click(
      within(editDialog).getByRole("button", { name: "Cancel" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
    fireEvent.click(screen.getByRole("link", { name: "+ Add warehouse" }));
    const createDialog = await screen.findByRole("dialog", {
      name: "Add warehouse",
    });
    expect(router.state.location.pathname).toBe("/warehouses/new");
    fireEvent.click(
      within(createDialog).getByRole("button", { name: "Cancel" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
  });

  it("shows not-found for removed warehouse inventory routes", async () => {
    const router = setup("/warehouses/1?warehouseId=2&shelfRow=A");
    for (const pathname of ["/warehouses/1", "/warehouses/404"]) {
      if (router.state.location.pathname !== pathname) {
        await act(async () => {
          await router.navigate(pathname);
        });
      }
      expect(
        screen.getByRole("heading", { level: 1, name: "Page not found" }),
      ).toBeTruthy();
      expect(screen.queryByLabelText("Search text input")).toBeNull();
      expect(screen.queryByRole("table")).toBeNull();
    }
  });

  /* Redundant and will be removed and tested in own file
  it("recomputes all-items search after an edit and restores filters even when the originating item is hidden", async () => {
    const router = setup(
      "/items?warehouseId=1&q=Drill&searchMode=name&shelfBay=03",
    );
    fireEvent.click(
      screen.getByRole("link", { name: "View details for Cordless Drill" }),
    );
    const detail = await screen.findByRole("dialog", {
      name: "Cordless Drill",
    });
    fireEvent.click(
      within(detail).getByRole("link", { name: "Edit item" }),
    );
    const edit = await screen.findByRole("dialog", {
      name: "Edit item"
    });
    fireEvent.change(within(edit).getByLabelText("Item name (required)"), {
      target: { value: "Renamed tool" },
    });
    fireEvent.click(within(edit).getByRole("button", { name: "Save changes" }));
    const updated = await screen.findByRole("dialog", { name: "Renamed tool" });
    fireEvent.click(
      within(updated).getByRole("button", { name: "Close" }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe("/items"));
    expect(
      new URLSearchParams(router.state.location.search).get("warehouseId"),
    ).toBe("1");
    expect(
      new URLSearchParams(router.state.location.search).get("shelfBay"),
    ).toBe("03");
    expect(screen.getByText("No matching items")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { level: 1 }),
    );
  });*/
});
