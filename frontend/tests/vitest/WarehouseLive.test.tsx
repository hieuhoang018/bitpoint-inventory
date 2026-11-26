import { liveItem } from "../fixtures/liveInventory";
import { QueryClient } from "@tanstack/react-query";
import { warehouseKeys } from "../../src/features/warehouses/warehouse.keys";
import { queryWrapper, installFixtureAdapter } from "../fixtures/apiAdapter";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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
import { createMemoryRouter, RouterProvider } from "react-router";
import { LiveApp } from "../../src/app/LiveApp";

const warehouse = {
  id: "1",
  name: "Central Depot",
  location: "Helsinki",
  itemCount: "2",
};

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
let restoreAdapter: () => void;
beforeEach(() => {
  restoreAdapter = installFixtureAdapter();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  restoreAdapter();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(entry = "/warehouses", client = new QueryClient()) {
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });
  render(<RouterProvider router={router} />, { wrapper: queryWrapper(client) });
  return router;
}

function backend(
  handler?: (
    url: string,
    options: RequestInit,
  ) => Response | Promise<Response> | undefined,
) {
  const requests: { url: string; method: string; body?: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, options: RequestInit = {}) => {
      requests.push({
        url,
        method: options.method ?? "GET",
        body: options.body as string | undefined,
      });
      const custom = handler?.(url, options);
      if (custom) return custom;
      if (url === "/api/items") return Response.json([]);
      if (url === "/api/warehouses") return Response.json([warehouse]);
      if (url === "/api/warehouses/1") return Response.json(warehouse);
      return new Response(null, { status: 404 });
    }),
  );
  return requests;
}

function fill(name: string, value: string) {
  fireEvent.change(screen.getByRole("textbox", { name }), {
    target: { value },
  });
}

describe("live warehouse list/create/edit", () => {
  async function chooseWarehouseToDelete() {
    await screen.findByRole("heading", { name: warehouse.name });
    fireEvent.click(screen.getByRole("button", { name: "Delete warehouse" }));
    const dialog = within(screen.getByRole("dialog"));
    const confirm = dialog.getByRole<HTMLButtonElement>("button", {
      name: "Delete warehouse",
    });
    expect(confirm.disabled).toBe(true);
    fireEvent.change(dialog.getByLabelText("Warehouse"), {
      target: { value: warehouse.id },
    });
    return { dialog, confirm };
  }

  it("deletes only the confirmed warehouse and refreshes the list", async () => {
    const second = {
      ...warehouse,
      id: "2",
      name: "West Depot",
      itemCount: "0",
    };
    let deleted = false;
    let finishDelete!: (response: Response) => void;
    const response = new Promise<Response>((resolve) => {
      finishDelete = resolve;
    });
    const requests = backend((url, options) => {
      if (url === "/api/warehouses" && options.method === "GET")
        return Response.json(deleted ? [second] : [warehouse, second]);
      if (url === "/api/warehouses/1" && options.method === "DELETE")
        return response;
    });
    mount();
    const first = await chooseWarehouseToDelete();
    fireEvent.click(first.dialog.getByRole("button", { name: "Cancel" }));
    expect(requests.filter(({ method }) => method === "DELETE")).toHaveLength(
      0,
    );

    const { confirm } = await chooseWarehouseToDelete();
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(requests.filter(({ method }) => method === "DELETE")).toEqual([
        { url: "/api/warehouses/1", method: "DELETE", body: undefined },
      ]),
    );
    deleted = true;
    await act(async () => finishDelete(new Response(null, { status: 204 })));
    await screen.findByText("Warehouse deleted.");
    expect(screen.queryByRole("heading", { name: warehouse.name })).toBeNull();
    expect(screen.getByRole("heading", { name: second.name })).toBeTruthy();
  });

  it("keeps the warehouse and explains how to resolve a backend conflict", async () => {
    backend((_url, options) =>
      options.method === "DELETE"
        ? new Response(null, { status: 409 })
        : undefined,
    );
    mount();
    const { confirm } = await chooseWarehouseToDelete();
    fireEvent.click(confirm);
    await screen.findByText(/Move the items to another warehouse/);
    expect(screen.getByRole("heading", { name: warehouse.name })).toBeTruthy();
  });

  it("checks the list instead of repeating a delete with an uncertain result", async () => {
    let removed = false;
    const requests = backend((url, options) => {
      if (options.method === "DELETE") {
        removed = true;
        return new Response(null, { status: 503 });
      }
      if (url === "/api/warehouses" && removed) return Response.json([]);
    });
    mount();
    const { confirm, dialog } = await chooseWarehouseToDelete();
    fireEvent.click(confirm);
    fireEvent.click(
      await dialog.findByRole("button", { name: "Check warehouse list" }),
    );
    await screen.findByText("Warehouse is no longer listed.");
    expect(requests.filter(({ method }) => method === "DELETE")).toHaveLength(
      1,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("protects an unsaved draft through Cancel, Keep editing and Discard", async () => {
    const requests = backend();
    const router = mount("/warehouses/new");
    fill("Warehouse name (required)", "Keep this draft");
    fireEvent.click(
      screen.getByRole("button", { name: "Cancel", exact: true }),
    );
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Discard unsaved changes?" }),
    ).toBeTruthy();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Keep editing" }),
    );
    expect(
      (
        screen.getByRole("textbox", {
          name: "Warehouse name (required)",
        }) as HTMLInputElement
      ).value,
    ).toBe("Keep this draft");
    fireEvent.click(
      screen.getByRole("button", { name: "Cancel", exact: true }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
    expect(requests.some((request) => request.method === "POST")).toBe(false);
  });

  it("recovers a failed detail read without initializing from the collection", async () => {
    let failed = true;
    backend((url) =>
      url === "/api/warehouses/1" && failed
        ? new Response(null, { status: 503 })
        : undefined,
    );
    mount("/warehouses/1/edit");
    const retry = await screen.findByRole("button", { name: "Retry" });
    expect(screen.queryByRole("textbox")).toBeNull();
    failed = false;
    fireEvent.click(retry);
    expect(
      await screen.findByRole("textbox", { name: "Warehouse name (required)" }),
    ).toBeTruthy();
  });

  it("does not dispatch an invalid warehouse detail id", async () => {
    const requests = backend();
    mount("/warehouses/0/edit");
    expect(
      await screen.findByRole("heading", { name: "Invalid warehouse link" }),
    ).toBeTruthy();
    expect(
      requests.some((request) => request.url === "/api/warehouses/0"),
    ).toBe(false);
  });

  it("ignores a late detail response from a cancelled edit route", async () => {
    let resolve!: (response: Response) => void;
    const old = new Promise<Response>((done) => {
      resolve = done;
    });
    backend((url) =>
      url === "/api/warehouses/1"
        ? old
        : url === "/api/warehouses/2"
          ? Response.json({
              id: "2",
              name: "Current detail",
              location: "Espoo",
              itemCount: "0",
            })
          : undefined,
    );
    const router = mount("/warehouses/1/edit");
    await screen.findByText("Loading warehouse for editing");
    await act(async () => {
      await router.navigate("/warehouses/2/edit");
    });
    await screen.findByRole("textbox", { name: "Warehouse name (required)" });
    await act(async () => resolve(Response.json(warehouse)));
    expect(
      (
        screen.getByRole("textbox", {
          name: "Warehouse name (required)",
        }) as HTMLInputElement
      ).value,
    ).toBe("Current detail");
  });

  it("renders validated backend cards independently of item availability", async () => {
    backend((url) =>
      url === "/api/items" ? new Response(null, { status: 503 }) : undefined,
    );
    mount();
    expect(
      await screen.findByRole("heading", { name: "Central Depot" }),
    ).toBeTruthy();
    expect(screen.getByText("Helsinki")).toBeTruthy();
    expect(
      screen.getByText("Reported item count").nextElementSibling?.textContent,
    ).toBe("2");
    expect(screen.queryByText("Distinct items in inventory")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Add warehouse" }).getAttribute("href"),
    ).toBe("/warehouses/new");
    expect(
      screen.getByRole("link", { name: "Edit Central Depot" }),
    ).toBeTruthy();
  });

  it("creates with trimmed fields, accepts a bodyless 201, and reloads the server collection", async () => {
    let saved = false;
    const requests = backend((url, options) => {
      if (url === "/api/items") return new Response(null, { status: 503 });
      if (options.method === "POST") {
        saved = true;
        return new Response(null, { status: 201 });
      }
      if (url === "/api/warehouses" && saved)
        return Response.json([
          warehouse,
          { id: "2", name: "New Depot", location: "Espoo", itemCount: "0" },
        ]);
    });
    const router = mount();
    fireEvent.click(await screen.findByRole("link", { name: "Add warehouse" }));
    fill("Warehouse name (required)", " New Depot ");
    fill("Physical location (required)", " Espoo ");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    expect(
      await screen.findByRole("heading", { name: "New Depot" }),
    ).toBeTruthy();
    expect(router.state.location.pathname).toBe("/warehouses");
    expect(requests.filter((request) => request.method === "POST")).toEqual([
      {
        url: "/api/warehouses",
        method: "POST",
        body: JSON.stringify({ name: "New Depot", location: "Espoo" }),
      },
    ]);
    expect(
      requests.filter(
        (request) =>
          request.url === "/api/warehouses" && request.method === "GET",
      ),
    ).toHaveLength(2);
    expect(screen.queryByText(/warehouse created/i)).toBeNull();
    expect(screen.queryByText(/changes reset on reload/i)).toBeNull();
  });

  it("loads fresh edit detail and sends only changed fields to the exact text id", async () => {
    const id = "9007199254740993";
    let updated = false;
    const requests = backend((url, options) => {
      if (options.method === "PATCH") {
        updated = true;
        return Response.json({ message: "updated" });
      }
      if (url === `/api/warehouses/${id}`)
        return Response.json({
          id,
          name: "Fresh detail",
          location: "Tampere",
          itemCount: "0",
        });
      if (url === "/api/warehouses" && updated)
        return Response.json([
          { id, name: "Renamed", location: "Tampere", itemCount: "0" },
        ]);
    });
    mount(`/warehouses/${id}/edit`);
    const name = await screen.findByRole("textbox", {
      name: "Warehouse name (required)",
    });
    expect((name as HTMLInputElement).value).toBe("Fresh detail");
    expect(screen.queryByText(/Warehouse ID/)).toBeNull();
    expect(
      (
        screen.getByRole("button", {
          name: "Save warehouse",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    fill("Warehouse name (required)", " Renamed ");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    expect(
      await screen.findByRole("heading", { name: "Renamed" }),
    ).toBeTruthy();
    expect(requests.find((request) => request.method === "PATCH")).toEqual({
      url: `/api/warehouses/${id}`,
      method: "PATCH",
      body: JSON.stringify({ name: "Renamed" }),
    });
  });

  it("retains a rejected draft without displaying a raw server body", async () => {
    backend((_url, options) =>
      options.method === "POST"
        ? new Response("private backend detail", { status: 400 })
        : undefined,
    );
    mount("/warehouses/new");
    fill("Warehouse name (required)", "My draft");
    fill("Physical location (required)", "Espoo");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    await screen.findByRole("alert");
    expect(
      (
        screen.getByRole("textbox", {
          name: "Warehouse name (required)",
        }) as HTMLInputElement
      ).value,
    ).toBe("My draft");
    expect(screen.queryByText(/private backend detail/)).toBeNull();
    expect(
      (
        screen.getByRole("button", {
          name: "Save warehouse",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });

  it("blocks repeat writes and navigation while saving, then completes after acknowledgement", async () => {
    let resolve!: (response: Response) => void;
    const pending = new Promise<Response>((done) => {
      resolve = done;
    });
    const requests = backend((_url, options) =>
      options.method === "POST" ? pending : undefined,
    );
    const router = mount();
    fireEvent.click(await screen.findByRole("link", { name: "Add warehouse" }));
    fill("Warehouse name (required)", "Pending");
    fill("Physical location (required)", "Espoo");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    await screen.findByRole("button", { name: "Saving…" });
    fireEvent.submit(
      screen
        .getByRole("textbox", { name: "Warehouse name (required)" })
        .closest("form")!,
    );
    await act(async () => {
      await router.navigate(-1);
    });
    expect(router.state.location.pathname).toBe("/warehouses/new");
    expect(
      screen.queryByRole("button", { name: "Discard changes" }),
    ).toBeNull();
    await act(async () => resolve(new Response(null, { status: 201 })));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
    expect(
      requests.filter((request) => request.method === "POST"),
    ).toHaveLength(1);
  });

  it("does not retry an uncertain create and requires explicit collection review", async () => {
    const requests = backend((_url, options) =>
      options.method === "POST"
        ? Promise.reject(new TypeError("connection lost"))
        : undefined,
    );
    const router = mount("/warehouses/new");
    fill("Warehouse name (required)", "Uncertain draft");
    fill("Physical location (required)", "Espoo");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    const review = await screen.findByRole("button", {
      name: "Review warehouses",
    });
    expect(
      (
        screen.getByRole("button", {
          name: "Save warehouse",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      requests.filter((request) => request.method === "POST"),
    ).toHaveLength(1);
    fireEvent.click(review);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/warehouses"),
    );
    await waitFor(() =>
      expect(
        requests.filter(
          (request) =>
            request.url === "/api/warehouses" && request.method === "GET",
        ),
      ).toHaveLength(2),
    );
  });

  it("keeps acknowledgement when refreshing the warehouse list fails", async () => {
    let saved = false;
    backend((url, options) => {
      if (options.method === "POST") {
        saved = true;
        return new Response(null, { status: 201 });
      }
      if (url === "/api/warehouses" && saved)
        return new Response(null, { status: 503 });
    });
    mount("/warehouses/new");
    fill("Warehouse name (required)", "Saved draft");
    fill("Physical location (required)", "Espoo");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    expect(
      await screen.findByText(/saved.*list.*could not be loaded/i),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  });

  it("does not initialize edit from a list snapshot after detail 404", async () => {
    backend((url) =>
      url === "/api/warehouses/1"
        ? new Response(null, { status: 404 })
        : undefined,
    );
    mount("/warehouses/1/edit");
    expect(
      await screen.findByRole("heading", {
        name: /warehouse no longer exists/i,
      }),
    ).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Back to warehouses" }),
    ).toBeTruthy();
  });

  it("retries invalid warehouse records without substituting zero counts or fixtures", async () => {
    let valid = false;
    backend((url) =>
      url === "/api/warehouses"
        ? Response.json(
            valid ? [warehouse] : [{ ...warehouse, itemCount: "broken" }],
          )
        : undefined,
    );
    mount();
    const retry = await screen.findByRole("button", { name: "Retry" });
    expect(screen.queryByRole("heading", { name: "Central Depot" })).toBeNull();
    valid = true;
    fireEvent.click(retry);
    expect(
      await screen.findByRole("heading", { name: "Central Depot" }),
    ).toBeTruthy();
  });
  it("waits for a fresh read despite a cached detail and keeps the form closed after failure", async () => {
    const client = new QueryClient();
    client.setQueryData(warehouseKeys.detail("1"), {
      ...warehouse,
      name: "Cached",
      itemCount: 2,
    });
    let resolve!: (response: Response) => void;
    const pending = new Promise<Response>((done) => {
      resolve = done;
    });
    let ready = false;
    backend((url) =>
      url === "/api/warehouses/1"
        ? ready
          ? Response.json({ ...warehouse, name: "Fresh" })
          : pending
        : undefined,
    );
    mount("/warehouses/1/edit", client);
    expect(screen.queryByRole("textbox")).toBeNull();
    await act(async () => resolve(new Response(null, { status: 503 })));
    const retry = await screen.findByRole("button", { name: "Retry" });
    expect(screen.queryByRole("textbox")).toBeNull();
    ready = true;
    fireEvent.click(retry);
    const name = await screen.findByRole("textbox", {
      name: "Warehouse name (required)",
    });
    expect((name as HTMLInputElement).value).toBe("Fresh");
    fill("Warehouse name (required)", "My unsaved draft");
    await act(async () =>
      client.setQueryData(warehouseKeys.detail("1"), {
        ...warehouse,
        name: "External change",
        itemCount: 2,
      }),
    );
    expect((name as HTMLInputElement).value).toBe("My unsaved draft");
  });

  it("retains the last successful warehouse cards and timestamp after a failed refresh", async () => {
    const client = new QueryClient();
    let fail = false;
    backend((url) =>
      url === "/api/warehouses" && fail
        ? new Response(null, { status: 503 })
        : undefined,
    );
    mount("/warehouses", client);
    await screen.findByRole("heading", { name: warehouse.name });
    fail = true;
    await act(async () => {
      await client.invalidateQueries({ queryKey: warehouseKeys.list });
    });
    await screen.findByText("Unable to load warehouses");
    expect(screen.getByRole("heading", { name: warehouse.name })).toBeTruthy();
    expect(screen.getByText(/Showing previously loaded data/)).toBeTruthy();
  });
  it("updates inventory warehouse labels after editing without rereading items", async () => {
    let name = warehouse.name;
    const requests = backend((url, options) => {
      if (options.method === "PATCH") {
        name = "Renamed warehouse";
        return Response.json({ message: "updated" });
      }
      if (url === "/api/items")
        return Response.json([
          {
            ...liveItem,
            locations: [{ ...liveItem.locations[0], warehouseId: "1" }],
          },
        ]);
      if (url.startsWith("/api/warehouses"))
        return Response.json(
          url === "/api/warehouses"
            ? [{ ...warehouse, name }]
            : { ...warehouse, name },
        );
    });
    const router = mount();
    fireEvent.click(
      await screen.findByRole("link", { name: "Edit Central Depot" }),
    );
    await screen.findByRole("textbox", { name: "Warehouse name (required)" });
    fill("Warehouse name (required)", "Renamed warehouse");
    fireEvent.click(screen.getByRole("button", { name: "Save warehouse" }));
    await screen.findByRole("heading", { name: "Renamed warehouse" });
    await act(async () => router.navigate("/items"));
    const row = await screen.findByRole("row", { name: /Live cable reel/ });
    expect(within(row).getByText("Renamed warehouse")).toBeTruthy();
    expect(
      requests.filter((request) => request.url === "/api/items"),
    ).toHaveLength(1);
  });
});
