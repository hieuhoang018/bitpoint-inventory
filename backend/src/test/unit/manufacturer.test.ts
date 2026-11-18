import { describe, expect, it, beforeAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { manufacturersData } from "./data/manufacturer_test_data.js";
import { resetTestDatabase } from "../../scripts/reset_test_db.js";

beforeAll(async () => {
  await resetTestDatabase();
});

describe("GET /api/manufacturers", () => {
  it("returns manufacturers", async () => {
    const response = await request(app).get("/api/manufacturers");

    const manufacturers = response.body;

    expect(response.status).toBe(200);
    expect(manufacturers).toHaveLength(manufacturersData.length);
    expect(manufacturers).toEqual(
      expect.arrayContaining(manufacturersData),
    );
  });

  it("returns a manufacturer by valid id", async () => {
    const response = await request(app).get(
      `/api/manufacturers/${manufacturersData[0].manufacturer_id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual(manufacturersData[0]);
  });

  it("returns 404 when manufacturer is not found", async () => {
    const response = await request(app).get("/api/manufacturers/999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "Manufacturer not found.",
    });
  });
});

describe("POST /api/manufacturers", () => {
  it("returns 400 when name is invalid", async () => {
    const response = await request(app)
      .post("/api/manufacturers")
      .send({ name: 123 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Name data is invalid or missing.",
    });
  });

  it("returns 400 when name is missing", async () => {
    const response = await request(app)
      .post("/api/manufacturers")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Name data is invalid or missing.",
    });
  });

  it("returns 400 when manufacturer already exists", async () => {
    const response = await request(app)
      .post("/api/manufacturers")
      .send({ name: manufacturersData[0].name });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Manufacturer with this name already exists.",
    });
  });

  it("creates a manufacturer", async () => {
    const response = await request(app)
      .post("/api/manufacturers")
      .send({ name: "Test Manufacturer" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
        manufacturer_id: "5",
        name: "Test Manufacturer"
    });
  });
});

describe("PATCH /api/manufacturers/:id", () => {
  it("returns 404 when manufacturer does not exist", async () => {
    const response = await request(app)
      .patch("/api/manufacturers/999")
      .send({ name: "Updated Manufacturer" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "No manufacturer exists with the specified ID.",
    });
  });

  it("updates manufacturer successfully", async () => {
    const manufacturer = manufacturersData[0];

    const response = await request(app)
      .patch(`/api/manufacturers/${manufacturer.manufacturer_id}`)
      .send({ name: "Updated Manufacturer" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "The manufacturer was successfully updated.",
    });
  });
});

describe("DELETE /api/manufacturers/:id", () => {
  it("returns 404 when manufacturer does not exist", async () => {
    const response = await request(app).delete("/api/manufacturers/999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "No manufacturer exists with the specified ID.",
    });
  });

  it("returns 409 when manufacturer is referenced by items", async () => {
    const response = await request(app).delete(
      `/api/manufacturers/${manufacturersData[0].manufacturer_id}`,
    );

    expect(response.status).toBe(409);
  });

  it("Adds a new manufacturer and then deletes it successfully", async () => {
    const response = await request(app)
      .post("/api/manufacturers")
      .send({ name: "Deleted manuf" });

    const manufacturerId = response.body.manufacturer_id;

    expect(response.status).toBe(201);

    const deleteResponse = await request(app)
      .delete(`/api/manufacturers/${manufacturerId}`);

    expect(deleteResponse.status).toBe(204);
  });
});