import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClient } from "@tanstack/react-query";
import { AxiosError, type AxiosAdapter } from "axios";
import { LiveApp } from "../../src/app/LiveApp";
import { api } from "../../src/shared/api/client";
import { queryWrapper } from "../fixtures/apiAdapter";
import { saveItemPhotos } from "../../src/features/inventory/lib/saveItemPhotos";

const originalAdapter = api.defaults.adapter;
const originalCreateUrl = URL.createObjectURL;
const originalRevokeUrl = URL.revokeObjectURL;
const revoke = vi.fn();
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
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = revoke;
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
  revoke.mockClear();
});
afterAll(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  URL.createObjectURL = originalCreateUrl;
  URL.revokeObjectURL = originalRevokeUrl;
});
const photo = (name = "new.jpg") =>
  new File(["new photo bytes"], name, { type: "image/jpeg" });

function setup(entry = "/items/123/edit", images = ["front.jpg", "back.webp"]) {
  const item = {
    id: "123",
    name: "Camera",
    price: "12" as string | null,
    images,
    nicknames: [],
    locations: [],
    serialNumber: null,
  };
  const writes: { body: FormData | Record<string, unknown>; method: string }[] =
    [];
  let photoFailure: "reject" | "lost" | null = null;
  let fieldFailure = false;
  let fieldResponseLost = false;
  let readFailure = false;
  let writeGate: Promise<void> | undefined;
  const adapter: AxiosAdapter = async (config) => {
    let data: unknown = [];
    let status = 200;
    if (config.method === "post" || config.method === "patch") {
      const body =
        config.data instanceof FormData ? config.data : JSON.parse(config.data);
      writes.push({ body, method: config.method });
      await writeGate;
      if (
        (body instanceof FormData && photoFailure === "reject") ||
        (!(body instanceof FormData) && fieldFailure)
      ) {
        throw new AxiosError(
          "Rejected",
          undefined,
          config,
          {},
          { config, status: 400, statusText: "", headers: {}, data: "" },
        );
      }
      if (body instanceof FormData) {
        const removed = JSON.parse(String(body.get("removeImages") ?? "[]"));
        item.images = item.images.filter((name) => !removed.includes(name));
        item.images.push(
          ...body.getAll("images").map((file) => (file as File).name),
        );
        if (body.has("name")) item.name = String(body.get("name"));
        if (photoFailure === "lost")
          throw new AxiosError("Lost response", "ERR_NETWORK", config);
      } else {
        if ("price" in body) item.price = body.price;
        if (body.removeImages)
          item.images = item.images.filter(
            (name) => !body.removeImages.includes(name),
          );
        if (fieldResponseLost)
          throw new AxiosError("Lost field response", "ERR_NETWORK", config);
      }
      status = config.method === "post" ? 201 : 200;
      data = { message: "Saved" };
    } else if (config.url === "/items/123") {
      if (readFailure)
        throw new AxiosError("Read failed", "ERR_NETWORK", config);
      data = item;
    } else if (config.url === "/items") data = [item];
    return {
      config,
      status,
      statusText: "",
      headers: {},
      data: JSON.stringify(data),
    };
  };
  api.defaults.adapter = adapter;
  const client = new QueryClient();
  const router = createMemoryRouter([{ path: "*", element: <LiveApp /> }], {
    initialEntries: [entry],
  });
  render(<RouterProvider router={router} />, { wrapper: queryWrapper(client) });
  return {
    item,
    writes,
    router,
    client,
    failPhotos: (value: typeof photoFailure) => {
      photoFailure = value;
    },
    failFields: () => {
      fieldFailure = true;
    },
    loseFieldResponse: () => {
      fieldResponseLost = true;
    },
    failRead: () => {
      readFailure = true;
    },
    holdWrites: () => {
      let release!: () => void;
      writeGate = new Promise<void>((resolve) => {
        release = resolve;
      });
      return release;
    },
  };
}

async function select(files = [photo()]) {
  fireEvent.change(await screen.findByLabelText("Add photos"), {
    target: { files },
  });
}
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

it("creates an item with several photos and shows all of them after reopening", async () => {
  const state = setup("/items/new", []);
  fireEvent.change(await screen.findByLabelText("Item name (required)"), {
    target: { value: "Camera" },
  });
  await select([photo(), photo("other.jpg")]);
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));
  await screen.findByRole("link", { name: "View details for Camera" });
  expect(state.writes).toHaveLength(1);
  expect(state.writes[0].method).toBe("post");
  expect(state.writes[0].body).toBeInstanceOf(FormData);
  fireEvent.click(
    screen.getByRole("link", { name: "View details for Camera" }),
  );
  expect(await screen.findByAltText("Camera — new.jpg")).toBeTruthy();
  expect(screen.getByAltText("Camera — other.jpg")).toBeTruthy();
  expect(revoke).toHaveBeenCalled();
});

it("keeps existing photos and serial numbers until the user clears them to add copies", async () => {
  setup("/items/new", []);
  const copies =
    await screen.findByLabelText<HTMLInputElement>("Number of copies");
  const serial = screen.getByLabelText<HTMLInputElement>("Serial number");
  fireEvent.change(serial, { target: { value: "SN-1" } });
  await select();
  expect(copies.readOnly).toBe(true);
  fireEvent.change(serial, { target: { value: "" } });
  expect(copies.readOnly).toBe(true);
  fireEvent.click(
    screen.getByRole("button", { name: "Remove selected new.jpg" }),
  );
  expect(copies.readOnly).toBe(false);
  fireEvent.change(copies, { target: { value: "2" } });
  fireEvent.change(copies, { target: { value: "1" } });
  expect(serial.disabled).toBe(false);
  expect(screen.getByLabelText("Add photos").matches(":disabled")).toBe(false);
});

it("keeps the price saved and the file selected after rejection, then retries only the upload", async () => {
  const state = setup();
  fireEvent.change(await screen.findByLabelText("Price (optional)"), {
    target: { value: "" },
  });
  await select();
  state.failPhotos("reject");
  save();
  await screen.findByText("Price cleared. Photo upload failed.");
  expect(state.writes).toHaveLength(2);
  expect(state.writes[0].body).toEqual({ price: null });
  expect(state.item.price).toBeNull();
  expect(screen.getByAltText("Selected new.jpg")).toBeTruthy();
  state.failPhotos(null);
  fireEvent.click(screen.getByRole("button", { name: "Retry photo upload" }));
  await screen.findByRole("link", { name: "Edit item" });
  expect(state.writes).toHaveLength(3);
  expect((state.writes[2].body as FormData).has("price")).toBe(false);
  expect(
    state.writes.filter((write) => !(write.body instanceof FormData)),
  ).toHaveLength(1);
});

it("stops before uploading if the field update is rejected", async () => {
  const state = setup();
  fireEvent.change(await screen.findByLabelText("Price (optional)"), {
    target: { value: "" },
  });
  await select();
  state.failFields();
  save();
  await screen.findByText(
    "The request could not be completed. Please try again.",
  );
  expect(state.writes).toHaveLength(1);
  expect(screen.getByAltText("Selected new.jpg")).toBeTruthy();
});

it("saves a photo-only same-name replacement and refreshes its display URL", async () => {
  const state = setup();
  const oldUrl = (await screen.findByAltText("front.jpg")).getAttribute("src");
  fireEvent.change(screen.getByLabelText("Replace front.jpg"), {
    target: { files: [photo("front.jpg")] },
  });
  save();
  const fresh = await screen.findByAltText("Camera — front.jpg");
  expect(fresh.getAttribute("src")).not.toBe(oldUrl);
  expect(state.writes).toHaveLength(1);
  const body = state.writes[0].body as FormData;
  expect(body.get("removeImages")).toBe('["front.jpg"]');
  expect(body.getAll("images")).toHaveLength(1);
});

it("can undo a removal, then remove the final saved photo through JSON", async () => {
  const state = setup("/items/123/edit", ["front.jpg"]);
  fireEvent.click(
    await screen.findByRole("button", { name: "Remove saved front.jpg" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Undo changes to front.jpg" }),
  );
  expect(
    (screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  fireEvent.click(
    screen.getByRole("button", { name: "Remove saved front.jpg" }),
  );
  save();
  await screen.findByRole("link", { name: "Edit item" });
  expect(state.writes[0].body).toEqual({ removeImages: ["front.jpg"] });
  expect(state.item.images).toEqual([]);
});

it("retains files for inspection after a lost response without resending automatically", async () => {
  const state = setup();
  await select();
  state.failPhotos("lost");
  save();
  await screen.findByRole("button", { name: "Check saved photos" });
  expect(state.writes).toHaveLength(1);
  expect(
    (
      screen.getByRole("button", {
        name: "Retry photo upload",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Check saved photos" }));
  await screen.findByAltText("Saved new.jpg");
  expect(screen.getByAltText("Selected new.jpg")).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Use current server item" }),
  );
  expect(state.writes).toHaveLength(1);
  expect(
    (screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
});

it("protects photo-only drafts on Cancel and discards without a write", async () => {
  const state = setup();
  await select();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await screen.findByRole("heading", { name: "Discard unsaved changes?" });
  fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
  await waitFor(() => expect(screen.queryByLabelText("Add photos")).toBeNull());
  expect(state.writes).toEqual([]);
});

it("returns to JSON creation after removing every selected photo", async () => {
  const state = setup("/items/new", []);
  fireEvent.change(await screen.findByLabelText("Item name (required)"), {
    target: { value: "Camera" },
  });
  await select();
  fireEvent.click(
    screen.getByRole("button", { name: "Remove selected new.jpg" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));
  await screen.findByRole("link", { name: "View details for Camera" });
  expect(state.writes).toHaveLength(1);
  expect(state.writes[0].body).not.toBeInstanceOf(FormData);
  expect(revoke).toHaveBeenCalled();
});

it("keeps a rejected create draft and file available for retry", async () => {
  const state = setup("/items/new", []);
  fireEvent.change(await screen.findByLabelText("Item name (required)"), {
    target: { value: "Camera" },
  });
  await select();
  state.failPhotos("reject");
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));
  await screen.findByText(
    "The request could not be completed. Please try again.",
  );
  expect(screen.getByAltText("Selected new.jpg")).toBeTruthy();
  state.failPhotos(null);
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));
  await screen.findByRole("link", { name: "View details for Camera" });
  expect(state.writes).toHaveLength(2);
});

it("locks an uncertain create until inventory review", async () => {
  const state = setup("/items/new", []);
  fireEvent.change(await screen.findByLabelText("Item name (required)"), {
    target: { value: "Camera" },
  });
  await select();
  state.failPhotos("lost");
  fireEvent.click(screen.getByRole("button", { name: "Save item" }));
  await screen.findByRole("button", { name: "Review inventory" });
  expect(
    (screen.getByRole("button", { name: "Save item" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(state.writes).toHaveLength(1);
});

it("blocks duplicate submits and keeps a replacement together after a field clear", async () => {
  const state = setup();
  fireEvent.change(await screen.findByLabelText("Price (optional)"), {
    target: { value: "" },
  });
  fireEvent.change(screen.getByLabelText("Replace front.jpg"), {
    target: { files: [photo("side.jpg")] },
  });
  const release = state.holdWrites();
  const saveButton = screen.getByRole("button", { name: "Save changes" });
  fireEvent.click(saveButton);
  fireEvent.click(saveButton);
  await waitFor(() => expect(state.writes).toHaveLength(1));
  expect(state.writes[0].body).toEqual({ price: null });
  expect(
    (screen.getByLabelText("Add photos") as HTMLInputElement).closest(
      "fieldset",
    )?.disabled,
  ).toBe(true);
  release();
  await screen.findByRole("link", { name: "Edit item" });
  expect(state.writes).toHaveLength(2);
  const body = state.writes[1].body as FormData;
  expect(body.get("removeImages")).toBe('["front.jpg"]');
  expect((body.get("images") as File).name).toBe("side.jpg");
  expect(state.item.images).toEqual(["back.webp", "side.jpg"]);
});

it("cancels only the pending photo after the price has been saved", async () => {
  const state = setup();
  fireEvent.change(await screen.findByLabelText("Price (optional)"), {
    target: { value: "" },
  });
  await select();
  state.failPhotos("reject");
  save();
  await screen.findByText("Price cleared. Photo upload failed.");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Discard changes" }),
  );
  await waitFor(() => expect(screen.queryByLabelText("Add photos")).toBeNull());
  expect(state.item.price).toBeNull();
  expect(state.item.images).toEqual(["front.jpg", "back.webp"]);
  expect(state.writes).toHaveLength(2);
});

it("requires inspection before retrying a lost replacement, including matching filenames", async () => {
  const state = setup();
  const before = (await screen.findByAltText("front.jpg")).getAttribute("src");
  fireEvent.change(screen.getByLabelText("Replace front.jpg"), {
    target: { files: [photo("front.jpg")] },
  });
  state.failPhotos("lost");
  save();
  fireEvent.click(
    await screen.findByRole("button", { name: "Check saved photos" }),
  );
  const checked = await screen.findByAltText("Saved front.jpg");
  expect(checked.getAttribute("src")).not.toBe(before);
  fireEvent.click(
    screen.getByRole("button", { name: "Allow retry of pending photos" }),
  );
  state.failPhotos(null);
  fireEvent.click(screen.getByRole("button", { name: "Retry photo upload" }));
  await screen.findByRole("link", { name: "Edit item" });
  expect(state.writes).toHaveLength(2);
  expect((state.writes[1].body as FormData).get("removeImages")).toBe(
    '["front.jpg"]',
  );
});

it("does not report an acknowledged upload as rejected when the refresh fails", async () => {
  const state = setup();
  await select();
  state.failRead();
  save();
  await waitFor(() => expect(screen.queryByLabelText("Add photos")).toBeNull());
  expect(state.writes).toHaveLength(1);
  expect(state.item.images).toContain("new.jpg");
  expect(screen.queryByText("Photo upload failed.")).toBeNull();
});

it("rejects collisions locally and allows undoing a replacement without a write", async () => {
  const state = setup();
  await select([photo("front.jpg")]);
  await screen.findByText(
    "front.jpg: use Replace on the saved photo or choose a different filename.",
  );
  expect(screen.queryByAltText("Selected front.jpg")).toBeNull();
  fireEvent.change(screen.getByLabelText("Replace front.jpg"), {
    target: { files: [photo("side.jpg")] },
  });
  expect(screen.getByAltText("Selected side.jpg")).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Undo changes to front.jpg" }),
  );
  expect(screen.queryByAltText("Selected side.jpg")).toBeNull();
  expect(
    (screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  expect(state.writes).toEqual([]);
});

it("checks an unconfirmed field clear before starting the photo upload", async () => {
  const state = setup();
  fireEvent.change(await screen.findByLabelText("Price (optional)"), {
    target: { value: "" },
  });
  await select();
  state.loseFieldResponse();
  save();
  await screen.findByText(
    "Item details save could not be confirmed. Photo upload has not started. Check the current item before retrying.",
  );
  expect(state.writes).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Check saved photos" }));
  await screen.findByRole("heading", { name: "Current saved item" });
  fireEvent.click(
    screen.getByRole("button", { name: "Allow retry of pending photos" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry photo upload" }));
  await screen.findByRole("link", { name: "Edit item" });
  expect(state.writes).toHaveLength(2);
  expect(state.writes[1].body).toBeInstanceOf(FormData);
  expect(state.item.price).toBeNull();
});

it("validates photos before sending any part of a split save", async () => {
  const state = setup();
  await screen.findByLabelText("Add photos");
  await expect(
    saveItemPhotos(
      "123",
      { price: null },
      {
        uploads: [
          {
            file: new File(["not a photo"], "bad.svg", {
              type: "image/svg+xml",
            }),
          },
        ],
        removed: [],
      },
      [],
    ),
  ).rejects.toThrow("choose a JPEG, PNG, or WebP image");
  expect(state.writes).toEqual([]);
  expect(state.item.price).toBe("12");
});

it("keeps retry locked when checking an uncertain photo save fails", async () => {
  const state = setup();
  await select();
  state.failPhotos("lost");
  save();
  await screen.findByRole("button", { name: "Check saved photos" });
  state.failRead();
  fireEvent.click(screen.getByRole("button", { name: "Check saved photos" }));
  await screen.findByText(
    "Could not check the saved photos. Try checking again.",
  );
  expect(
    screen.queryByRole("button", { name: "Allow retry of pending photos" }),
  ).toBeNull();
  expect(
    (
      screen.getByRole("button", {
        name: "Retry photo upload",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(screen.getByAltText("Selected new.jpg")).toBeTruthy();
  expect(state.writes).toHaveLength(1);
});
