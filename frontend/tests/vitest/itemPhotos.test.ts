import { expect, it } from "vitest";
import {
  validatePhotos,
  photoRemovals,
  type PhotoDraft,
} from "../../src/features/inventory/lib/itemPhotos";

const file = (name = "photo.jpg", type = "image/jpeg", size = 1) =>
  new File([new Uint8Array(size)], name, { type });
const draft = (...files: File[]): PhotoDraft => ({
  uploads: files.map((file) => ({ file })),
  removed: [],
});

it("validates upload limits independently of the number of stored photos", () => {
  const saved = Array.from({ length: 12 }, (_, i) => `old-${i}.jpg`);
  expect(validatePhotos(draft(file()), saved)).toBeNull();
  expect(
    validatePhotos(draft(file("max.jpg", "image/jpeg", 5 * 1024 * 1024))),
  ).toBeNull();
  expect(
    validatePhotos(draft(file("large.jpg", "image/jpeg", 5 * 1024 * 1024 + 1))),
  ).toContain("5 MiB");
  expect(
    validatePhotos(
      draft(...Array.from({ length: 11 }, (_, i) => file(`${i}.jpg`))),
    ),
  ).toContain("10");
});

it.each([
  ["p.jpg", "image/jpeg"],
  ["p.JPEG", "image/jpeg"],
  ["p.png", "image/png"],
  ["p.webp", "image/webp"],
])("accepts supported file %s", (name, type) =>
  expect(validatePhotos(draft(file(name, type)))).toBeNull(),
);

it.each([
  ["p.svg", "image/svg+xml"],
  ["p.jpg", "text/plain"],
  ["../p.jpg", "image/jpeg"],
  ["p\\x.jpg", "image/jpeg"],
  ["a".repeat(252) + ".jpg", "image/jpeg"],
])("rejects unsupported filename or type %s", (name, type) =>
  expect(validatePhotos(draft(file(name, type)))).not.toBeNull(),
);

it("requires an explicit replacement and rejects duplicate pending filenames", () => {
  expect(validatePhotos(draft(file()), ["photo.jpg"])).toContain("Replace");
  expect(validatePhotos(draft(file(), file()))).toContain("another selected");
  const replacement = {
    uploads: [{ file: file(), replaces: "photo.jpg" }],
    removed: ["photo.jpg"],
  };
  expect(validatePhotos(replacement, ["photo.jpg"])).toBeNull();
  expect(photoRemovals(replacement)).toEqual(["photo.jpg"]);
});
