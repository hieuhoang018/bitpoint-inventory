import { describe, it, expect, afterAll } from "vitest";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { saveImage } from "../../services/imageService.js";
import { fileURLToPath } from "node:url";

const fixturePath = fileURLToPath(
    new URL("../fixtures/test.webp", import.meta.url)
)

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

describe("saveImage", () => {
    afterAll(async () => {
        await rm(path.join(imagesFolderPath!, "999"), {
            recursive: true
        });
    });
    
    it("saves an image to the filesystem", async () => {
        const image = await readFile(fixturePath);

        const saved = await saveImage(999, "unit-test.webp", image);
        await new Promise(resolve => setTimeout(resolve, 3000));

        expect(saved).toBe(true);

        const savedPath = path.join(imagesFolderPath!, "999", "unit-test.webp");
        const savedImage = await readFile(savedPath);

        expect(savedImage.equals(image)).toBe(true);
    });
});