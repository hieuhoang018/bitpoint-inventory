import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { warehousesData } from "./data/warehouse_test_data.js";
import { resetTestDatabase } from "../../scripts/reset_test_db.js";

beforeAll(async () => {
  await resetTestDatabase();
});

describe("GET /api/warehouses", () => {
  it("returns warehouses", async () => {
    const response = await request(app).get("/api/warehouses");

    const warehouses = response.body;

    expect(response.status).toBe(200);
    expect(warehouses).toHaveLength(2);
    expect(warehouses).toEqual(expect.arrayContaining(warehousesData));
  });
});

describe("GET /api/warehouses with pagination", () => {
  it("returns the requested page and total count", async () => {
    const response = await request(app).get("/api/warehouses?page=2&limit=1");

    expect(response.status).toBe(200);
    expect(response.headers["x-total-count"]).toBe("2");
    expect(response.body).toEqual([warehousesData[1]]);
  });

  it.each(["page=0", "limit=101", "limit=abc"])(
    "returns 400 for %s",
    async (query) => {
      const response = await request(app).get("/api/warehouses?" + query);

      expect(response.status).toBe(400);
    },
  );
});

describe("GET /api/warehouses/1", () => {
  it("returns warehouse with given id", async () => {
    const response = await request(app).get("/api/warehouses/1");

    const warehouse = response.body;

    expect(response.status).toBe(200);
    expect(warehouse).toEqual(warehousesData[0]);
  });
});

describe("GET /api/warehouses/91925345", () => {
  it("returns 404 not found", async () => {
    const response = await request(app).get("/api/warehouses/91925345");

    const warehouse = response.body;

    expect(response.status).toBe(404);
    expect(warehouse).toEqual({
      error: "No warehouse exists with this ID.",
    });
  });
});

describe("GET /api/warehouses/abc", () => {
  it("returns 400 due to invalid ID", async () => {
    const response = await request(app).get("/api/warehouses/abc");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "The ID is invalid. ID must be integer.",
    });
  });
});

describe("POST /api/warehouses - valid warehouse", () => {
  it("creates a new warehouse", async () => {
    const newWarehouse = {
      name: "New warehouse",
      location: "Antarctica",
    };

    const response = await request(app)
      .post("/api/warehouses")
      .send(newWarehouse);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: "Warehouse created.",
      warehouseId: "3",
    });
  });
});

describe("POST /api/warehouses - missing name field", () => {
  it("missing name", async () => {
    const newWarehouse = {
      location: "Antarctica",
    };

    const response = await request(app)
      .post("/api/warehouses")
      .send(newWarehouse);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Required data is missing or invalid.",
    });
  });
});

describe("POST /api/warehouses - missing location field", () => {
  it("missing name", async () => {
    const newWarehouse = {
      name: "Warehouse",
    };

    const response = await request(app)
      .post("/api/warehouses")
      .send(newWarehouse);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Required data is missing or invalid.",
    });
  });
});

describe("PATCH /api/warehouses/:id - change location", () => {
  it("updates location to warehouse", async () => {
    const response = await request(app).patch("/api/warehouses/1").send({
      location: "Vantaa",
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "The warehouse was succesfully updated.",
    });
  });
});

describe("PATCH /api/warehouses/:id - change location", () => {
  it("updates name to warehouse", async () => {
    const response = await request(app).patch("/api/warehouses/1").send({
      name: "Same but different",
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "The warehouse was succesfully updated.",
    });
  });
});

describe("PATCH /api/warehouses/:id - null location", () => {
  it("returns 400, location cant be nulled", async () => {
    const response = await request(app).patch("/api/warehouses/1").send({
      location: null,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error:
        "The ID is invalid (ID must be an integer), or a required field (name or location) is set to null.",
    });
  });
});

describe("PATCH /api/warehouses/:id - null name", () => {
  it("returns 400, name cant be nulled", async () => {
    const response = await request(app).patch("/api/warehouses/1").send({
      name: null,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error:
        "The ID is invalid (ID must be an integer), or a required field (name or location) is set to null.",
    });
  });
});

describe("DELETE /api/warehouses/:id - existing warehouse with items", () => {
  it("deletes the warehouse", async () => {
    const response = await request(app).delete("/api/warehouses/1");

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error:
        "The warehouse cannot be deleted because it still has items stored in it.",
    });
  });
});

describe("DELETE /api/warehouses/:id - warehouse not found", () => {
  it("returns 404 when the warehouse does not exist", async () => {
    const response = await request(app).delete("/api/warehouses/999999");

    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/warehouses/:id - existing warehouse with no items", () => {
  it("deletes the warehouse", async () => {
    const response = await request(app).delete("/api/warehouses/3");

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
  });
});
