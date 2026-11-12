
import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { resetTestDatabase } from "../../scripts/reset_test_db.js"; 
import { deviceTypesData } from "./data/device_type_test_data.js"; 

beforeAll(async () => {
  await resetTestDatabase();
});

describe("GET /api/device-types", () => {
  it("returns device types", async () => {
    const response = await request(app).get("/api/device-types");

    const deviceTypes = response.body;

    expect(response.status).toBe(200);
    expect(deviceTypes).toHaveLength(deviceTypesData.length);
    expect(deviceTypes).toEqual(expect.arrayContaining(deviceTypesData));
  });

  it("returns a device type by valid id", async () => {
    const deviceType = deviceTypesData[0];

    const response = await request(app).get(
      `/api/device-types/${deviceType.device_type_id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual(deviceType);
  });

  it("returns 404 when device type is not found", async () => {
    const response = await request(app).get("/api/device-types/999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "Device type not found.",
    });
  });
});

describe("POST /api/device-types", () => {
  it("returns 400 when name is invalid", async () => {
    const response = await request(app)
      .post("/api/device-types")
      .send({ name: 123 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Name data is invalid or missing.",
    });
  });

  it("returns 400 when name is missing", async () => {
    const response = await request(app)
      .post("/api/device-types")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Name data is invalid or missing.",
    });
  });

  it("returns 400 when device type already exists", async () => {
    const response = await request(app)
      .post("/api/device-types")
      .send({ name: deviceTypesData[0].name });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Device type with this name already exists.",
    });
  });

  it("creates a device type", async () => {
    const response = await request(app)
      .post("/api/device-types")
      .send({ name: "Test Device Type" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      device_type_id: "4",
      name: "Test Device Type",
    });
  });
});

describe("PATCH /api/device-types/:id", () => {
  it("returns 404 when device type does not exist", async () => {
    const response = await request(app)
      .patch("/api/device-types/999")
      .send({ name: "Updated Device Type" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "No device type exists with the specified ID.",
    });
  });

  it("updates device type successfully", async () => {
    const deviceType = deviceTypesData[0];

    const response = await request(app)
      .patch(`/api/device-types/${deviceType.device_type_id}`)
      .send({ name: "Updated Device Type" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "The device type was successfully updated.",
    });
  });
});

describe("DELETE /api/device-types/:id", () => {
  it("returns 404 when device type does not exist", async () => {
    const response = await request(app).delete("/api/device-types/999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "No device type exists with the specified ID.",
    });
  });

  it("returns 400 when ID is invalid", async () => {
    const response = await request(app).delete("/api/device-types/abc");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "The ID is invalid. ID must be integer.",
    });
  });

  it("deletes device type successfully", async () => {
    // Create a device type specifically for this test.
    const response = await request(app)
      .post("/api/device-types")
      .send({ name: "Temporary Device Type" });

    const deviceTypeId = response.body.device_type_id;

    expect(response.status).toBe(201);

    const deleteResponse = await request(app).delete(
      `/api/device-types/${deviceTypeId}`,
    );

    expect(deleteResponse.status).toBe(204);
  });
});
