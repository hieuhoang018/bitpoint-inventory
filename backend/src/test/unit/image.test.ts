import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { resetTestDatabase } from "../../scripts/reset_test_db.js";

beforeAll(async () => {
  await resetTestDatabase();
});

const fixturePath = fileURLToPath(
  new URL("../fixtures/test.webp", import.meta.url),
);

describe("GET /api/images/1/test.webp", () => {
  it("returns the requested image", async () => {
    const response = await request(app).get("/api/images/1/test.webp");

    const expectedImage = await readFile(fixturePath);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("image/webp");
    expect(response.body).toEqual(expectedImage);
  });
});

describe("GET /api/images/999999/no-image.webp", () => {
  it("returns 404 not found", async () => {
    const response = await request(app).get("/api/images/999999/no-image.webp");

    expect(response.status).toBe(404);
  });
});

describe("GET api/images/:id/:filename - file type validation", () => {
  it("should accept an allowed file extension", async () => {
    const response = await request(app).get("/api/images/1/test.png");

    // The file might not exist, but it should pass file type validation.
    expect(response.status).toBe(404);
  });

  it("should reject an unsupported file extension", async () => {
    const response = await request(app).get("/api/images/1/test.gif");

    expect(response.status).toBe(400);
  });
});
