import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  act,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ManufacturerCreateModal } from "../../src/features/manufacturers/ManufacturerCreateModal";
import { DeviceTypeCreateModal } from "../../src/features/device-types/DeviceTypeCreateModal";
import { ApiRequestError } from "../../src/shared/api/errors";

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

for (const [resource, Component] of [
  ["manufacturer", ManufacturerCreateModal],
  ["device type", DeviceTypeCreateModal],
] as const) {
  describe(resource, () => {
    function mount(
      onSave = vi.fn(async (_values: { readonly name: string }) => {}),
    ) {
      const onSaved = vi.fn();
      const router = createMemoryRouter(
        [
          {
            path: "/new",
            element: (
              <Component
                onSave={onSave}
                onSaved={onSaved}
                onCancel={() => router.navigate("/")}
              />
            ),
          },
          { path: "/", element: <p>Collection</p> },
        ],
        { initialEntries: ["/new"] },
      );
      render(<RouterProvider router={router} />);
      const input = screen.getByRole("textbox");
      const save = () => fireEvent.submit(input.closest("form")!);
      return { onSave, onSaved, input, save, router };
    }
    it("rejects whitespace and submits a trimmed name", async () => {
      const { input, save, onSave, onSaved } = mount();
      fireEvent.change(input, { target: { value: "   " } });
      save();
      await waitFor(() =>
        expect(input.getAttribute("aria-invalid")).toBe("true"),
      );
      expect(onSave).not.toHaveBeenCalled();
      fireEvent.change(input, { target: { value: "  Example  " } });
      save();
      await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
      expect(onSave).toHaveBeenCalledWith({ name: "Example" });
    });
    it("prevents duplicate submissions and leaving during a pending save", async () => {
      let resolve!: () => void;
      const onSave = vi.fn(
        () =>
          new Promise<void>((done) => {
            resolve = done;
          }),
      );
      const { input, save, onSaved, router } = mount(onSave);
      fireEvent.change(input, { target: { value: "Example" } });
      save();
      save();
      await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
      await waitFor(() =>
        expect((input as HTMLInputElement).disabled).toBe(true),
      );
      fireEvent(
        screen.getByRole("dialog"),
        new Event("cancel", { cancelable: true }),
      );
      expect(router.state.location.pathname).toBe("/new");
      expect(onSaved).not.toHaveBeenCalled();
      await act(async () => resolve());
      await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    });
    it("retains the draft and shows a safe error after rejection", async () => {
      const { input, save, onSaved } = mount(
        vi.fn(async () => {
          throw new Error("secret server details");
        }),
      );
      fireEvent.change(input, { target: { value: "Example" } });
      save();
      await waitFor(() =>
        expect(screen.getByRole("alert").textContent).toContain(
          "could not be saved",
        ),
      );
      expect((input as HTMLInputElement).value).toBe("Example");
      expect(document.body.textContent).not.toContain("secret server details");
      expect(onSaved).not.toHaveBeenCalled();
    });
    it("requires draft confirmation on Escape and supports keeping or discarding", async () => {
      const { input, router } = mount();
      fireEvent.change(input, { target: { value: "Draft" } });
      fireEvent(
        screen.getByRole("dialog"),
        new Event("cancel", { cancelable: true }),
      );
      await screen.findByRole("button", { name: "Keep editing" });
      fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
      expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
        "Draft",
      );
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      fireEvent.click(
        await screen.findByRole("button", { name: "Discard changes" }),
      );
      await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    });
    it("blocks retrying an uncertain save until the collection is reviewed", async () => {
      const onSave = vi.fn(async () => {
        throw new ApiRequestError(
          {
            kind: "network",
            operation: "create",
            userMessage: "Connection lost",
          },
          true,
        );
      });
      const { input, save, onSaved, router } = mount(onSave);
      fireEvent.change(input, { target: { value: "Example" } });
      save();
      await screen.findByRole("button", { name: "Review collection" });
      save();
      expect(onSave).toHaveBeenCalledOnce();
      expect(onSaved).not.toHaveBeenCalled();
      fireEvent.click(
        screen.getByRole("button", { name: "Review collection" }),
      );
      await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    });
  });
}

import { ScreenPreview } from "../../src/demo/screens/ScreenPreview";

it.each(["/manufacturers", "/device-types"])(
  "opens and saves %s from the development preview without network access",
  async (path) => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const router = createMemoryRouter(
        [{ path: "*", element: <ScreenPreview /> }],
        { initialEntries: [path] },
      );
      render(<RouterProvider router={router} />);
      fireEvent.click(
        screen.getByRole("button", { name: /Add (manufacturer|device type)/ }),
      );
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Preview name" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /Save (manufacturer|device type)/ }),
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(screen.getByRole("status").textContent).toContain("Preview name");
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  },
);
