import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { installFixtureAdapter, queryWrapper } from "../fixtures/apiAdapter";
import { LiveApp } from "../../src/app/LiveApp";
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
afterEach(cleanup);

it.each(["manufacturer", "device type"])(
  "creates and refreshes live %s records",
  async (resource) => {
    const restore = installFixtureAdapter();
    const records: Record<string, string>[] = [];
    const path = resource === "manufacturer" ? "manufacturers" : "device-types";
    const idField =
      resource === "manufacturer" ? "manufacturer_id" : "device_type_id";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === `/api/${path}` && init?.method === "POST") {
          const { name } = JSON.parse(String(init.body));
          records.push({ [idField]: "1", name });
          return Response.json(
            { message: "Successfully created." },
            { status: 201 },
          );
        }
        if (url === `/api/${path}`) return Response.json(records);
        return Response.json([]);
      }),
    );
    try {
      const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
        initialEntries: ["/reference-data"],
      });
      render(<RouterProvider router={router} />, { wrapper: queryWrapper() });
      fireEvent.click(
        await screen.findByRole("button", {
          name: `Add ${resource}`,
          exact: true,
        }),
      );
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "  New name  " },
      });
      fireEvent.click(
        screen.getByRole("button", { name: `Save ${resource}`, exact: true }),
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await screen.findByText("New name");
      expect(records).toEqual([{ [idField]: "1", name: "New name" }]);
    } finally {
      restore();
      vi.unstubAllGlobals();
    }
  },
);

it("keeps a confirmed save successful when refreshing fails, then retries only the read", async () => {
  const restore = installFixtureAdapter();
  let saved = false;
  let failRefresh = true;
  let writes = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/manufacturers") {
        if (init?.method === "POST") {
          saved = true;
          writes++;
          return new Response(null, { status: 201 });
        }
        if (saved && failRefresh) return new Response(null, { status: 503 });
        return Response.json(
          saved ? [{ manufacturer_id: "1", name: "Persisted name" }] : [],
        );
      }
      return Response.json([]);
    }),
  );
  try {
    const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
      initialEntries: ["/reference-data"],
    });
    render(<RouterProvider router={router} />, { wrapper: queryWrapper() });
    await screen.findByText("No manufacturers yet.");
    fireEvent.click(
      screen.getByRole("button", { name: "Add manufacturer", exact: true }),
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Persisted name" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save manufacturer", exact: true }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(
      screen.getByText("Manufacturer created and saved to the server."),
    ).toBeTruthy();
    expect(screen.getByText(/Refresh failed/)).toBeTruthy();
    failRefresh = false;
    fireEvent.click(
      screen.getByRole("button", { name: "Retry manufacturers" }),
    );
    await screen.findByText("Persisted name");
    expect(writes).toBe(1);
  } finally {
    restore();
    vi.unstubAllGlobals();
  }
});

it("retries a failed catalog independently without calling it an empty collection", async () => {
  const restore = installFixtureAdapter();
  let fail = true;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/manufacturers")
        return fail
          ? new Response(null, { status: 503 })
          : Response.json([{ manufacturer_id: "1", name: "Recovered maker" }]);
      if (url === "/api/device-types")
        return Response.json([{ device_type_id: "2", name: "Existing type" }]);
      return Response.json([]);
    }),
  );
  try {
    const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
      initialEntries: ["/reference-data"],
    });
    render(<RouterProvider router={router} />, { wrapper: queryWrapper() });
    await screen.findByText("Could not load manufacturers.");
    await screen.findByText("Existing type");
    expect(screen.queryByText("No manufacturers yet.")).toBeNull();
    fail = false;
    fireEvent.click(
      screen.getByRole("button", { name: "Retry manufacturers" }),
    );
    await screen.findByText("Recovered maker");
    expect(screen.queryByText("Could not load manufacturers.")).toBeNull();
  } finally {
    restore();
    vi.unstubAllGlobals();
  }
});

it("preserves the draft and blocks another POST after develop returns a server-side write failure", async () => {
  const restore = installFixtureAdapter();
  let writes = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/manufacturers" && init?.method === "POST") {
        writes++;
        return Response.json(
          { error: "Internal server error" },
          { status: 500 },
        );
      }
      return Response.json([]);
    }),
  );
  try {
    const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
      initialEntries: ["/reference-data"],
    });
    render(<RouterProvider router={router} />, { wrapper: queryWrapper() });
    fireEvent.click(
      screen.getByRole("button", { name: "Add manufacturer", exact: true }),
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Kept draft" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save manufacturer", exact: true }),
    );
    await screen.findByRole("button", { name: "Review collection" });
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
      "Kept draft",
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Save manufacturer",
          exact: true,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(writes).toBe(1);
    expect(screen.queryByText(/created and saved to the server/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Review collection" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(writes).toBe(1);
  } finally {
    restore();
    vi.unstubAllGlobals();
  }
});
