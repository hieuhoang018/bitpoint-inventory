import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { installFixtureAdapter } from "../fixtures/apiAdapter";
import {
  createReference,
  getReferences,
} from "../../src/shared/api/reference.api";

let restore: () => void;
beforeEach(() => {
  restore = installFixtureAdapter();
});
afterEach(() => {
  restore();
  vi.unstubAllGlobals();
});

const catalogs = [
  { kind: "manufacturers", idField: "manufacturer_id" },
  { kind: "device-types", idField: "device_type_id" },
] as const;

for (const { kind, idField } of catalogs) {
  it.each(["1", 2, "9007199254740993"])(
    `maps ${kind} responses with ID %s to display records`,
    async (id) => {
      const fetch = vi.fn(async (_url: string) =>
        Response.json([{ [idField]: id, name: "Example" }]),
      );
      vi.stubGlobal("fetch", fetch);
      expect(await getReferences(kind)).toEqual([
        { id: String(id), name: "Example" },
      ]);
      expect(fetch.mock.calls[0]?.[0]).toBe(`/api/${kind}`);
    },
  );

  it.each([
    0,
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    "01",
    "not-an-id",
    "1e3",
    "2.5",
    "9223372036854775808",
    null,
  ])(`rejects invalid ${kind} ID %s`, async (id) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([{ [idField]: id, name: "Example" }])),
    );
    await expect(getReferences(kind)).rejects.toMatchObject({
      failure: { kind: "decode" },
    });
  });

  it(`accepts the ${kind} POST acknowledgement and trims the request`, async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) =>
      Response.json({ message: "Successfully created." }, { status: 201 }),
    );
    vi.stubGlobal("fetch", fetch);
    await createReference(kind, { name: " Example " });
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]?.[0]).toBe(`/api/${kind}`);
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
      name: "Example",
    });
  });
}

it("rejects the obsolete generic ID response rather than silently losing identity", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([{ id: "1", name: "Example" }])),
  );
  await expect(getReferences("manufacturers")).rejects.toMatchObject({
    failure: { kind: "decode" },
  });
});

it("does not read a POST response body to confirm a successful acknowledgement", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 201 })),
  );
  await expect(
    createReference("manufacturers", { name: "Example" }),
  ).resolves.toBeUndefined();
});

it("keeps a rejected write definite and hides arbitrary backend error text", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ error: "private text" }, { status: 400 }),
    ),
  );
  await expect(
    createReference("device-types", { name: "Example" }),
  ).rejects.toMatchObject({
    failure: { kind: "http", status: 400 },
    uncertain: false,
  });
});

it("treats develop's server-side write errors as uncertain without guessing a conflict reason", async () => {
  const fetch = vi.fn(async () =>
    Response.json({ error: "private SQL constraint" }, { status: 500 }),
  );
  vi.stubGlobal("fetch", fetch);
  await expect(
    createReference("manufacturers", { name: "Example" }),
  ).rejects.toMatchObject({
    message: "The request could not be completed. Please try again.",
    uncertain: true,
  });
  expect(fetch).toHaveBeenCalledOnce();
});

it("marks a lost write confirmation uncertain without retrying", async () => {
  const fetch = vi.fn(async () => {
    throw new Error("disconnected");
  });
  vi.stubGlobal("fetch", fetch);
  await expect(
    createReference("manufacturers", { name: "Example" }),
  ).rejects.toMatchObject({ uncertain: true });
  expect(fetch).toHaveBeenCalledOnce();
});
