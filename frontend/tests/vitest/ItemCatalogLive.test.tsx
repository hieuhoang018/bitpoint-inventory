import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClient } from "@tanstack/react-query";
import { LiveApp } from "../../src/app/LiveApp";
import { installFixtureAdapter, queryWrapper } from "../fixtures/apiAdapter";
import { liveWarehouse } from "../fixtures/liveInventory";
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value() {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value() {
      this.open = false;
    },
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function setup(entry: string) {
  const restore = installFixtureAdapter();
  const item = {
    id: "123",
    name: "Existing device",
    description: null as string | null,
    barcode: "00123",
    serialNumber: null,
    price: "0",
    unit: null,
    manufacturer: "Maker",
    deviceType: "Type",
    nicknames: null,
    images: null,
    locations: null,
  };
  const writes: { method: string; body: Record<string, unknown> }[] = [];
  let detailFails = false;
  let listFails = false;
  let writeResponse: (() => Promise<Response>) | undefined;
  let manufacturerFails = false;
  let manufacturerDelay = 0;
  let manufacturers = [
    { manufacturer_id: "1", name: "Maker" },
    { manufacturer_id: "3", name: "Other maker" },
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url, "http://test").pathname;
      if (path === "/api/warehouses") return Response.json([liveWarehouse]);
      if (path === "/api/manufacturers") {
        if (manufacturerDelay)
          await new Promise((done) => setTimeout(done, manufacturerDelay));
        return manufacturerFails
          ? new Response(null, { status: 503 })
          : Response.json(manufacturers);
      }
      if (path === "/api/device-types")
        return Response.json([
          { device_type_id: "2", name: "Type" },
          { device_type_id: "4", name: "Other type" },
        ]);
      if (
        path.startsWith("/api/items") &&
        (init?.method === "POST" || init?.method === "PATCH")
      ) {
        const body = JSON.parse(String(init.body));
        writes.push({ method: init.method, body });
        if (writeResponse) return writeResponse();
        if (typeof body.name === "string") item.name = body.name;
        if (typeof body.description === "string" || body.description === null)
          item.description = body.description;
        if (body.manufacturerId === 3) item.manufacturer = "Other maker";
        return Response.json(
          { message: "Saved." },
          { status: init.method === "POST" ? 201 : 200 },
        );
      }
      if (path === "/api/items/123")
        return detailFails
          ? new Response(null, { status: 503 })
          : Response.json(item);
      if (path === "/api/items")
        return listFails
          ? new Response(null, { status: 503 })
          : Response.json([item]);
      return new Response(null, { status: 404 });
    }),
  );
  const client = new QueryClient();
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });
  function mount() {
    render(<RouterProvider router={router} />, {
      wrapper: queryWrapper(client),
    });
  }
  return {
    restore,
    setListFailure: (value: boolean) => {
      listFails = value;
    },
    setManufacturerDelay: (value: number) => {
      manufacturerDelay = value;
    },
    setManufacturers: (value: typeof manufacturers) => {
      manufacturers = value;
    },
    setWriteResponse: (response: () => Promise<Response>) => {
      writeResponse = response;
    },
    setManufacturerFailure: (value: boolean) => {
      manufacturerFails = value;
    },
    item,
    writes,
    client,
    router,
    mount,
    setDetailFailure: (value: boolean) => {
      detailFails = value;
    },
  };
}
it("creates an item with catalog IDs and displays its saved multiline description", async () => {
  const data = setup("/items");
  try {
    data.mount();
    fireEvent.click(
      await screen.findByRole("link", { name: "Add item", exact: true }),
    );
    await screen.findByRole("option", { name: "Maker", exact: true });
    fireEvent.change(screen.getByLabelText("Item name (required)"), {
      target: { value: "New device" },
    });
    const description =
      "Includes a spare battery.\nStore in the original case.";
    fireEvent.change(screen.getByLabelText("Description (optional)"), {
      target: { value: `  ${description}  ` },
    });
    fireEvent.change(
      screen.getByRole("combobox", { name: "Manufacturer", exact: true }),
      { target: { value: "1" } },
    );
    fireEvent.change(
      screen.getByRole("combobox", { name: "Device type", exact: true }),
      { target: { value: "2" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Save item", exact: true }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(data.writes).toHaveLength(1);
    expect(data.writes[0].body).toMatchObject({
      name: "New device",
      description,
      manufacturerId: 1,
      deviceTypeId: 2,
    });
    expect(data.writes[0].body).not.toHaveProperty("manufacturer");
    await screen.findByText("New device");
    fireEvent.click(
      screen.getByRole("link", { name: "View details for New device" }),
    );
    const details = within(
      await screen.findByRole("dialog", { name: "New device" }),
    );
    await details.findByText(
      (_, element) => element?.textContent === description,
    );
    expect(
      details.getByText("Device type").nextElementSibling?.textContent,
    ).toBe("Type");
    expect(
      details.getByText("Manufacturer").nextElementSibling?.textContent,
    ).toBe("Maker");
  } finally {
    data.restore();
  }
});
it("creates multiple copies in one POST and confirms the count after saving", async () => {
  const data = setup("/items/new");
  try {
    data.mount();
    const copies = await screen.findByRole<HTMLInputElement>("spinbutton", {
      name: "Number of copies",
    });
    expect(copies.value).toBe("1");
    fireEvent.change(screen.getByLabelText("Item name (required)"), {
      target: { value: "USB-C Cable" },
    });
    fireEvent.change(copies, { target: { value: "101" } });
    fireEvent.click(screen.getByRole("button", { name: "Save copies" }));
    await waitFor(() =>
      expect(copies.getAttribute("aria-invalid")).toBe("true"),
    );
    expect(data.writes).toHaveLength(0);

    fireEvent.change(copies, { target: { value: "3" } });
    expect(
      screen.getByLabelText<HTMLInputElement>("Serial number").disabled,
    ).toBe(true);
    expect(screen.getByLabelText("Add photos").matches(":disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Save copies" }));
    await screen.findByText(/3 copies created\./);
    expect(data.writes).toEqual([
      {
        method: "POST",
        body: { name: "USB-C Cable", copies: 3, locations: [], nicknames: [] },
      },
    ]);
  } finally {
    data.restore();
  }
});

it("prefills, updates and clears a saved description through Edit item", async () => {
  const data = setup("/items/123/edit");
  data.item.description = "Original description";
  try {
    data.mount();
    const label = "Description (optional)";
    const updated = "Includes a spare battery.\nStore in the original case.";
    const field = await screen.findByLabelText<HTMLTextAreaElement>(label);
    expect(field.value).toBe("Original description");
    fireEvent.change(field, { target: { value: `  ${updated}  ` } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText((_, element) => element?.textContent === updated);
    expect(data.writes).toEqual([
      { method: "PATCH", body: { description: updated } },
    ]);

    fireEvent.click(screen.getByRole("link", { name: "Edit item" }));
    const reopened = await screen.findByLabelText<HTMLTextAreaElement>(label);
    expect(reopened.value).toBe(updated);
    fireEvent.change(reopened, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByRole("link", { name: "Edit item" });
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Description" })).toBeNull(),
    );
    expect(data.writes[1]).toEqual({
      method: "PATCH",
      body: { description: null },
    });
  } finally {
    data.restore();
  }
});
it("preselects IDs from names-only GET and patches only the changed selection", async () => {
  const data = setup("/items/123/edit");
  try {
    data.mount();
    const field = await screen.findByRole("combobox", {
      name: "Manufacturer (optional)",
    });
    expect((field as HTMLSelectElement).value).toBe("1");
    fireEvent.change(field, { target: { value: "3" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Save changes", exact: true }),
    );
    await waitFor(() => expect(data.writes).toHaveLength(1));
    expect(data.writes[0]).toEqual({
      method: "PATCH",
      body: { manufacturerId: 3 },
    });
    await waitFor(() =>
      expect(data.router.state.location.pathname).toBe("/items/123"),
    );
  } finally {
    data.restore();
  }
});
it("does not initialize an edit form from cached detail after a failed fresh read", async () => {
  const data = setup("/items/123/edit");
  try {
    data.client.setQueryData(["item", "123"], data.item);
    data.setDetailFailure(true);
    data.mount();
    await screen.findByText(/Could not load fresh item data/);
    expect(screen.queryByLabelText("Item name (required)")).toBeNull();
    expect(screen.queryByRole("combobox", { name: /Manufacturer/ })).toBeNull();
    data.setDetailFailure(false);
    fireEvent.click(screen.getByRole("button", { name: "Retry item" }));
    await screen.findByRole("combobox", { name: "Manufacturer (optional)" });
    expect(data.writes).toHaveLength(0);
  } finally {
    data.restore();
  }
});

it.each(["/items/new", "/items/123/edit"])(
  "protects pending and uncertain saves and keeps rejected drafts at %s",
  async (path) => {
    const data = setup(path);
    try {
      let resolve!: (value: Response) => void;
      data.setWriteResponse(
        () =>
          new Promise<Response>((done) => {
            resolve = done;
          }),
      );
      data.mount();
      if (path.endsWith("new")) {
        await screen.findByRole("option", { name: "Maker", exact: true });
        fireEvent.change(screen.getByLabelText("Item name (required)"), {
          target: { value: "Kept draft" },
        });
      } else {
        const maker = await screen.findByRole("combobox", {
          name: "Manufacturer (optional)",
        });
        fireEvent.change(maker, { target: { value: "3" } });
      }
      const saveLabel = path.endsWith("new") ? "Save item" : "Save changes";
      const form = screen
        .getByRole("button", { name: saveLabel, exact: true })
        .closest("form")!;
      fireEvent.submit(form);
      fireEvent.submit(form);
      await waitFor(() => expect(data.writes).toHaveLength(1));
      await waitFor(() =>
        expect(
          (
            screen.getByRole("button", {
              name: "Saving…",
              exact: true,
            }) as HTMLButtonElement
          ).disabled,
        ).toBe(true),
      );
      fireEvent(
        screen.getByRole("dialog"),
        new Event("cancel", { cancelable: true }),
      );
      expect(data.router.state.location.pathname).toBe(path);
      resolve(new Response(null, { status: 400 }));
      await screen.findByRole("alert");
      expect(data.router.state.location.pathname).toBe(path);
      expect(
        (
          screen.getByRole("button", {
            name: saveLabel,
            exact: true,
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
      data.setWriteResponse(async () => new Response(null, { status: 500 }));
      fireEvent.click(
        screen.getByRole("button", { name: saveLabel, exact: true }),
      );
      await screen.findByRole("button", {
        name: "Review inventory",
        exact: true,
      });
      expect(
        (
          screen.getByRole("button", {
            name: saveLabel,
            exact: true,
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(true);
      expect(data.writes).toHaveLength(2);
      fireEvent.click(
        screen.getByRole("button", { name: "Review inventory", exact: true }),
      );
      await waitFor(() =>
        expect(data.router.state.location.pathname).toBe("/items"),
      );
    } finally {
      data.restore();
    }
  },
);

it("retries catalog loading without resetting the item draft, and preserves a removed selected ID", async () => {
  const data = setup("/items/new");
  try {
    data.setManufacturerFailure(true);
    data.mount();
    await screen.findByText("Manufacturers could not be loaded.");
    expect(screen.queryByText(/No manufacturers available/)).toBeNull();
    fireEvent.change(screen.getByLabelText("Item name (required)"), {
      target: { value: "Still drafting" },
    });
    data.setManufacturerFailure(false);
    fireEvent.click(
      screen.getByRole("button", { name: "Retry manufacturers" }),
    );
    await screen.findByRole("option", { name: "Maker", exact: true });
    expect(
      (screen.getByLabelText("Item name (required)") as HTMLInputElement).value,
    ).toBe("Still drafting");
    const maker = screen.getByRole("combobox", {
      name: "Manufacturer",
      exact: true,
    });
    fireEvent.change(maker, { target: { value: "1" } });
    data.client.setQueryData(
      ["reference-data", "manufacturers"],
      [{ id: "3", name: "Other maker" }],
    );
    await screen.findByRole("option", {
      name: "Current selection (unavailable)",
    });
    expect((maker as HTMLSelectElement).value).toBe("1");
    fireEvent.click(
      screen.getByRole("button", { name: "Save item", exact: true }),
    );
    await waitFor(() =>
      expect(maker.getAttribute("aria-invalid")).toBe("true"),
    );
    expect(data.writes).toHaveLength(0);
  } finally {
    data.restore();
  }
});

it("refreshes catalog options without resetting typed values or selected IDs", async () => {
  const data = setup("/items/new");
  try {
    data.mount();
    await screen.findByRole("option", { name: "Maker", exact: true });
    fireEvent.change(screen.getByLabelText("Item name (required)"), {
      target: { value: "Kept while managing catalogs" },
    });
    const maker = screen.getByRole("combobox", {
      name: "Manufacturer",
      exact: true,
    });
    fireEvent.change(maker, { target: { value: "1" } });
    data.setManufacturers([
      { manufacturer_id: "1", name: "Maker" },
      { manufacturer_id: "5", name: "New saved maker" },
    ]);
    await act(async () => {
      await data.client.invalidateQueries({
        queryKey: ["reference-data", "manufacturers"],
      });
    });
    await screen.findByRole("option", { name: "New saved maker", exact: true });
    expect((maker as HTMLSelectElement).value).toBe("1");
    expect(
      (screen.getByLabelText("Item name (required)") as HTMLInputElement).value,
    ).toBe("Kept while managing catalogs");
    expect(
      screen.queryByRole("link", { name: /Manage manufacturers/ }),
    ).toBeNull();
  } finally {
    data.restore();
  }
});

it("keeps an initialized edit draft mounted while retrying a failed catalog", async () => {
  const data = setup("/items/123/edit");
  try {
    data.setManufacturerFailure(true);
    data.mount();
    await screen.findByText("Manufacturers could not be loaded.");
    fireEvent.change(screen.getByLabelText("Item name (required)"), {
      target: { value: "Edit survives catalog Retry" },
    });
    data.setManufacturerFailure(false);
    data.setManufacturerDelay(100);
    fireEvent.click(
      screen.getByRole("button", { name: "Retry manufacturers", exact: true }),
    );
    await screen.findByRole("option", { name: "Maker", exact: true });
    expect(
      (screen.getByLabelText("Item name (required)") as HTMLInputElement).value,
    ).toBe("Edit survives catalog Retry");
  } finally {
    data.restore();
  }
});

it.each(["/items/new", "/items/123/edit"])(
  "keeps acknowledgement-only saves confirmed if refresh fails at %s",
  async (path) => {
    const data = setup(path);
    try {
      data.mount();
      await screen.findByRole("option", { name: "Maker", exact: true });
      fireEvent.change(screen.getByLabelText("Item name (required)"), {
        target: { value: "Saved despite refresh failure" },
      });
      data.setListFailure(true);
      if (path.endsWith("edit")) data.setDetailFailure(true);
      fireEvent.click(
        screen.getByRole("button", {
          name: path.endsWith("new") ? "Save item" : "Save changes",
          exact: true,
        }),
      );
      await waitFor(() =>
        expect(data.router.state.location.pathname).toBe(
          path.endsWith("new") ? "/items" : "/items/123",
        ),
      );
      await screen.findByText(
        /was saved, but the refreshed list could not be loaded/,
      );
      expect(
        screen.queryByText("Demo data — changes reset on reload"),
      ).toBeNull();
      expect(data.writes).toHaveLength(1);
      expect(
        screen.queryByRole("button", { name: "Save changes", exact: true }),
      ).toBeNull();
    } finally {
      data.restore();
    }
  },
);
