import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import {
  saveImage,
  deleteImage,
  cleanupImageDirectory,
  resolveImagePath,
} from "../../services/imageService.js";
import { fileURLToPath } from "node:url";
import { resetTestDatabase } from "../../scripts/reset_test_db.js";

beforeAll(async () => {
  await resetTestDatabase();
});

const fixturePath = fileURLToPath(
  new URL("../fixtures/test.webp", import.meta.url),
);

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

describe("saveImage", () => {
  afterAll(async () => {
    await rm(path.join(imagesFolderPath!, "999"), {
      recursive: true,
      force: true, // Force to ignore the deletion if directory does not exist anymore.
    });
  });

  it("saves an image to the filesystem", async () => {
    const image = await readFile(fixturePath);

    const saved = await saveImage(
      imagesFolderPath!,
      "999",
      "unit-test.webp",
      image,
    );

    expect(saved).toBe(true);

    const savedPath = path.join(imagesFolderPath!, "999", "unit-test.webp");
    const savedImage = await readFile(savedPath);

    expect(savedImage.equals(image)).toBe(true);
  });

  it("does not delete a directory containing images", async () => {
    const image = await readFile(fixturePath);

    await saveImage(imagesFolderPath!, "999", "unit-test.webp", image);
    await cleanupImageDirectory(imagesFolderPath!, "999");

    const savedPath = path.join(imagesFolderPath!, "999", "unit-test.webp");

    // Expect image to still exist
    const savedImage = await readFile(savedPath);
    expect(savedImage.equals(image)).toBe(true);
  });

  it("deletes an image from the filesystem", async () => {
    const deleted = await deleteImage(
      imagesFolderPath!,
      "999",
      "unit-test.webp",
    );

    expect(deleted).toBe(true);

    const savedPath = path.join(imagesFolderPath!, "999", "unit-test.webp");

    // Expect file to not exist anymore
    await expect(readFile(savedPath)).rejects.toThrow();
  });

  it("deletes an empty image directory", async () => {
    const imageDirectory = path.join(imagesFolderPath!, "999");

    await cleanupImageDirectory(imagesFolderPath!, "999");

    // Expect directory to no longer exist
    await expect(readdir(imageDirectory)).rejects.toThrow();
  });

  it("returns false when the image does not exist", async () => {
    const deleted = await deleteImage(
      imagesFolderPath!,
      "999",
      "nonexistent.webp",
    );

    expect(deleted).toBe(false);
  });
});

describe("resolveImagePath", () => {
  const imagesFolderPath = "C:/test/images";

  it("returns a valid path inside the images directory", () => {
    const result = resolveImagePath(imagesFolderPath, "1", "test.png");

    expect(result).not.toBeNull();
  });

  it("rejects path traversal attempts", () => {
    const result = resolveImagePath(imagesFolderPath, "1", "../../secret.txt");

    expect(result).toBeNull();
  });

  it("rejects paths outside the images directory", () => {
    const result = resolveImagePath(imagesFolderPath, "..", "secret.txt");

    expect(result).toBeNull();
  });
});
