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
it("rejects malformed responses", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([{ id: 1, name: "Invalid" }])),
  );
  await expect(getReferences("manufacturers")).rejects.toMatchObject({
    failure: { kind: "decode" },
  });
});
it("preserves large textual IDs", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json([{ id: "9007199254740993", name: "Example" }]),
    ),
  );
  expect(await getReferences("device-types")).toEqual([
    { id: "9007199254740993", name: "Example" },
  ]);
});
it("accepts acknowledgement-only writes and trims names", async () => {
  const fetch = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(null, { status: 201 }),
  );
  vi.stubGlobal("fetch", fetch);
  await createReference("manufacturers", { name: " Example " });
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
    name: "Example",
  });
});
it("reports safe duplicate errors", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ error: "private text" }, { status: 409 }),
    ),
  );
  await expect(
    createReference("device-types", { name: "Duplicate" }),
  ).rejects.toMatchObject({
    message: "This name already exists. Choose another name.",
    uncertain: false,
  });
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
