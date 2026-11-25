import { afterEach, describe, expect, it, vi } from "vitest";
import { type AxiosAdapter } from "axios";
import { api } from "../../src/shared/api/client";
import { createItem, updateItem } from "../../src/shared/api/item.api";

const originalAdapter = api.defaults.adapter;
afterEach(() => {
  api.defaults.adapter = originalAdapter;
});

function respond(status: number) {
  const adapter = vi.fn<AxiosAdapter>(async (config) => ({
    config,
    data: "",
    status,
    statusText: "",
    headers: {},
  }));
  api.defaults.adapter = adapter;
  return adapter;
}

const item = {
  name: "Camera",
  price: 0,
  nicknames: ["Front camera"],
  locations: [
    {
      warehouseId: 1,
      shelfRow: "A",
      shelfBay: "03",
      shelfLocation: "02",
      quantity: 0,
    },
  ],
};

function photo(name = "front.jpg") {
  return new File(["photo bytes"], name, { type: "image/jpeg" });
}

describe("item write request encoding", () => {
  it("preserves JSON creation for existing callers and an empty file selection", async () => {
    const adapter = respond(201);
    await createItem(item);
    await createItem(item, []);
    for (const [config] of adapter.mock.calls) {
      expect(config).toMatchObject({ url: "/items", method: "post" });
      expect(JSON.parse(config.data)).toEqual(item);
      expect(config.headers.getContentType()).toContain("application/json");
    }
  });

  it("preserves real nulls and photo removals in a file-free JSON edit", async () => {
    const adapter = respond(200);
    const patch = { price: null, removeImages: ["front.jpg"] };
    await updateItem("42", patch, []);
    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: "/items/42", method: "patch" });
    expect(JSON.parse(config.data)).toEqual(patch);
    expect(config.headers.getContentType()).toContain("application/json");
  });

  it("creates multipart with repeated image fields, JSON arrays, and zero values", async () => {
    const adapter = respond(201);
    const images = [photo(), photo("back.jpg")];
    await createItem({ ...item, description: undefined }, images);
    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: "/items", method: "post" });
    expect(config.data).toBeInstanceOf(FormData);
    const body = config.data as FormData;
    expect(body.getAll("images")).toEqual(images);
    expect(body.get("name")).toBe("Camera");
    expect(body.get("price")).toBe("0");
    expect(body.has("description")).toBe(false);
    expect(JSON.parse(body.get("nicknames") as string)).toEqual(item.nicknames);
    expect(JSON.parse(body.get("locations") as string)).toEqual(item.locations);
    expect(config.headers.toJSON()).not.toHaveProperty("Content-Type");
  });

  it("keeps replacement removals and files in the same multipart PATCH", async () => {
    const adapter = respond(200);
    const image = photo();
    const locations = { "7": { quantity: null }, new: item.locations[0] };
    await updateItem(
      "42",
      { removeImages: [image.name], nicknames: [], locations, price: 0 },
      [image],
    );
    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: "/items/42", method: "patch" });
    const body = config.data as FormData;
    expect(body.getAll("images")).toEqual([image]);
    expect(JSON.parse(body.get("removeImages") as string)).toEqual([
      image.name,
    ]);
    expect(body.get("nicknames")).toBe("[]");
    expect(JSON.parse(body.get("locations") as string)).toEqual(locations);
    expect(body.get("price")).toBe("0");
    expect(config.headers.toJSON()).not.toHaveProperty("Content-Type");
  });

  it("sends image-only edits even when there are no scalar changes", async () => {
    const adapter = respond(200);
    const image = photo();
    await updateItem("42", {}, [image]);
    expect([...adapter.mock.calls[0][0].data.entries()]).toEqual([
      ["images", image],
    ]);
  });

  it.each(["price", "manufacturerId", "deviceTypeId", "description"])(
    "rejects multipart scalar null for %s before sending any request",
    async (field) => {
      const adapter = respond(200);
      await expect(
        updateItem("42", { [field]: null }, [photo()]),
      ).rejects.toThrow(
        `Save the cleared ${field} field in a JSON request before uploading images.`,
      );
      expect(adapter).not.toHaveBeenCalled();
    },
  );

  it("allows a JSON clear followed by an independent upload request", async () => {
    const adapter = respond(200);
    await updateItem("42", { price: null });
    await updateItem("42", {}, [photo()]);
    expect(JSON.parse(adapter.mock.calls[0][0].data)).toEqual({ price: null });
    const upload = adapter.mock.calls[1][0].data as FormData;
    expect(upload.has("price")).toBe(false);
    expect(upload.getAll("images")).toHaveLength(1);
  });

  it("keeps existing status validation for multipart writes", async () => {
    respond(200);
    await expect(createItem(item, [photo()])).rejects.toMatchObject({
      failure: { kind: "http", status: 200 },
      uncertain: true,
    });
    respond(201);
    await expect(updateItem("42", {}, [photo()])).rejects.toMatchObject({
      failure: { kind: "http", status: 201 },
      uncertain: true,
    });
  });
});
