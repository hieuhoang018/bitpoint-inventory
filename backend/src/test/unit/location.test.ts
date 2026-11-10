import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../app.js";

// Tests that modify data only touch locations created in this file (row "T*"),
// so they do not interfere with item or warehouse tests sharing the database.

describe("GET /api/locations", () => {
  it("returns all locations with item counts", async () => {
    const response = await request(app).get("/api/locations");

    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThanOrEqual(6);
    expect(response.body).toEqual(
      expect.arrayContaining([
        {
          id: "3",
          warehouseId: "1",
          shelfRow: "A",
          shelfBay: "2",
          shelfLocation: "1",
          itemCount: "1",
        },
        {
          id: "6",
          warehouseId: "1",
          shelfRow: "D",
          shelfBay: "1",
          shelfLocation: "1",
          itemCount: "0",
        },
      ]),
    );
  });
});

describe("GET /api/locations?warehouseId=2", () => {
  it("returns only locations in the given warehouse", async () => {
    const response = await request(app).get("/api/locations?warehouseId=2");

    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThanOrEqual(2);
    for (const location of response.body) {
      expect(location.warehouseId).toBe("2");
    }
  });
});

describe("GET /api/locations?warehouseId=abc", () => {
  it("returns 400 due to invalid warehouse ID", async () => {
    const response = await request(app).get("/api/locations?warehouseId=abc");

    expect(response.status).toBe(400);
  });
});

describe("GET /api/locations/4", () => {
  it("returns location with given id", async () => {
    const response = await request(app).get("/api/locations/4");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: "4",
      warehouseId: "1",
      shelfRow: "C",
      shelfBay: "1",
      shelfLocation: "2",
      itemCount: "1",
    });
  });
});

describe("GET /api/locations/999999", () => {
  it("returns 404 not found", async () => {
    const response = await request(app).get("/api/locations/999999");

    expect(response.status).toBe(404);
  });
});

describe("GET /api/locations/abc", () => {
  it("returns 400 due to invalid ID", async () => {
    const response = await request(app).get("/api/locations/abc");

    expect(response.status).toBe(400);
  });
});

describe("POST /api/locations - multiple valid locations", () => {
  it("creates all locations and returns their ids in order", async () => {
    const response = await request(app)
      .post("/api/locations")
      .send([
        {
          warehouseId: 2,
          shelfRow: "T1",
          shelfBay: "1",
          shelfLocation: "1",
        },
        {
          warehouseId: 2,
          shelfRow: "T1",
          shelfBay: "1",
          shelfLocation: "2",
        },
      ]);

    expect(response.status).toBe(201);
    expect(response.body.locationIds).toHaveLength(2);

    const first = await request(app).get(
      `/api/locations/${response.body.locationIds[0]}`,
    );
    expect(first.body).toMatchObject({
      warehouseId: "2",
      shelfRow: "T1",
      shelfBay: "1",
      shelfLocation: "1",
      itemCount: "0",
    });
  });
});

describe("POST /api/locations - trims shelf fields", () => {
  it("stores trimmed values", async () => {
    const response = await request(app)
      .post("/api/locations")
      .send([
        {
          warehouseId: 2,
          shelfRow: "  T2 ",
          shelfBay: " 1",
          shelfLocation: "1 ",
        },
      ]);

    expect(response.status).toBe(201);

    const created = await request(app).get(
      `/api/locations/${response.body.locationIds[0]}`,
    );
    expect(created.body).toMatchObject({
      shelfRow: "T2",
      shelfBay: "1",
      shelfLocation: "1",
    });
  });
});

describe("POST /api/locations - not an array", () => {
  it("returns 400", async () => {
    const response = await request(app).post("/api/locations").send({
      warehouseId: 2,
      shelfRow: "T3",
      shelfBay: "1",
      shelfLocation: "1",
    });

    expect(response.status).toBe(400);
  });
});

describe("POST /api/locations - empty array", () => {
  it("returns 400", async () => {
    const response = await request(app).post("/api/locations").send([]);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/locations - missing shelf field", () => {
  it("returns 400 and creates nothing", async () => {
    const response = await request(app)
      .post("/api/locations")
      .send([
        {
          warehouseId: 2,
          shelfRow: "T4",
          shelfBay: "1",
          shelfLocation: "1",
        },
        { warehouseId: 2, shelfRow: "T4", shelfBay: "1" },
      ]);

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("index 1");

    const list = await request(app).get("/api/locations?warehouseId=2");
    expect(
      list.body.some((l: { shelfRow: string }) => l.shelfRow === "T4"),
    ).toBe(false);
  });
});

describe("POST /api/locations - blank shelf field", () => {
  it("returns 400", async () => {
    const response = await request(app)
      .post("/api/locations")
      .send([
        { warehouseId: 2, shelfRow: "   ", shelfBay: "1", shelfLocation: "1" },
      ]);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/locations - warehouse does not exist", () => {
  it("returns 400", async () => {
    const response = await request(app)
      .post("/api/locations")
      .send([
        {
          warehouseId: 999999,
          shelfRow: "T5",
          shelfBay: "1",
          shelfLocation: "1",
        },
      ]);

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("index 0");
  });
});

describe("POST /api/locations - already exists", () => {
  it("returns 409 and creates nothing", async () => {
    const response = await request(app)
      .post("/api/locations")
      .send([
        {
          warehouseId: 1,
          shelfRow: "T6",
          shelfBay: "1",
          shelfLocation: "1",
        },
        // seeded location 1
        { warehouseId: 1, shelfRow: "A", shelfBay: "1", shelfLocation: "1" },
      ]);

    expect(response.status).toBe(409);
    expect(response.body.error).toContain("index 1");

    const list = await request(app).get("/api/locations?warehouseId=1");
    expect(
      list.body.some((l: { shelfRow: string }) => l.shelfRow === "T6"),
    ).toBe(false);
  });
});

describe("POST /api/locations - duplicate within request", () => {
  it("returns 409", async () => {
    const location = {
      warehouseId: 2,
      shelfRow: "T7",
      shelfBay: "1",
      shelfLocation: "1",
    };
    const response = await request(app)
      .post("/api/locations")
      .send([location, { ...location, shelfRow: " T7 " }]);

    expect(response.status).toBe(409);
    expect(response.body.error).toContain("index 1");
  });
});

describe("PATCH /api/locations/:id", () => {
  async function createLocation(shelfRow: string): Promise<string> {
    const response = await request(app)
      .post("/api/locations")
      .send([{ warehouseId: 2, shelfRow, shelfBay: "1", shelfLocation: "1" }]);
    return response.body.locationIds[0];
  }

  it("renames shelf fields", async () => {
    const id = await createLocation("T8");

    const response = await request(app)
      .patch(`/api/locations/${id}`)
      .send({ shelfBay: "5", shelfLocation: " 6 " });

    expect(response.status).toBe(200);

    const updated = await request(app).get(`/api/locations/${id}`);
    expect(updated.body).toMatchObject({
      shelfRow: "T8",
      shelfBay: "5",
      shelfLocation: "6",
    });
  });

  it("returns 400 when trying to move to another warehouse", async () => {
    const id = await createLocation("T9");

    const response = await request(app)
      .patch(`/api/locations/${id}`)
      .send({ warehouseId: 1 });

    expect(response.status).toBe(400);
  });

  it("returns 400 for an unknown field", async () => {
    const id = await createLocation("T10");

    const response = await request(app)
      .patch(`/api/locations/${id}`)
      .send({ quantity: 3 });

    expect(response.status).toBe(400);
  });

  it("returns 400 for an empty shelf field", async () => {
    const id = await createLocation("T11");

    const response = await request(app)
      .patch(`/api/locations/${id}`)
      .send({ shelfRow: "" });

    expect(response.status).toBe(400);
  });

  it("returns 400 when nothing to update", async () => {
    const id = await createLocation("T12");

    const response = await request(app).patch(`/api/locations/${id}`).send({});

    expect(response.status).toBe(400);
  });

  it("returns 409 when the new position already exists", async () => {
    const id = await createLocation("T13");
    await createLocation("T14");

    const response = await request(app)
      .patch(`/api/locations/${id}`)
      .send({ shelfRow: "T14" });

    expect(response.status).toBe(409);
  });

  it("returns 404 when the location does not exist", async () => {
    const response = await request(app)
      .patch("/api/locations/999999")
      .send({ shelfRow: "T15" });

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid ID", async () => {
    const response = await request(app)
      .patch("/api/locations/abc")
      .send({ shelfRow: "T16" });

    expect(response.status).toBe(400);
  });
});

describe("DELETE /api/locations/:id - empty location", () => {
  it("deletes the location", async () => {
    const created = await request(app)
      .post("/api/locations")
      .send([
        {
          warehouseId: 2,
          shelfRow: "T17",
          shelfBay: "1",
          shelfLocation: "1",
        },
      ]);
    const id = created.body.locationIds[0];

    const response = await request(app).delete(`/api/locations/${id}`);

    expect(response.status).toBe(204);

    const deleted = await request(app).get(`/api/locations/${id}`);
    expect(deleted.status).toBe(404);
  });
});

describe("DELETE /api/locations/:id - location with items", () => {
  it("returns 409", async () => {
    // seeded location 3 holds item 2
    const response = await request(app).delete("/api/locations/3");

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error:
        "The location cannot be deleted because it still has items stored in it.",
    });
  });
});

describe("DELETE /api/locations/:id - not found", () => {
  it("returns 404", async () => {
    const response = await request(app).delete("/api/locations/999999");

    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/locations/:id - invalid ID", () => {
  it("returns 400", async () => {
    const response = await request(app).delete("/api/locations/abc");

    expect(response.status).toBe(400);
  });
});
