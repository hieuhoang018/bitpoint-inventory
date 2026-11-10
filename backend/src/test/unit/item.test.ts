import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { itemsData } from "./data/item_test_data.js";

// creates locations in warehouse 2 (rows "I*", only used by this file)
// so item tests do not change locations other test files depend on
async function createLocations(rows: string[]): Promise<string[]> {
  const response = await request(app)
    .post("/api/locations")
    .send(
      rows.map((shelfRow) => ({
        warehouseId: 2,
        shelfRow,
        shelfBay: "1",
        shelfLocation: "1",
      })),
    );
  return response.body.locationIds;
}

// POST /api/items does not return the new id, so look the item up by name
async function findItemByName(name: string) {
  const response = await request(app).get(
    `/api/items?searchByName=${encodeURIComponent(name)}`,
  );
  return response.body[0];
}

const searchParameters = [
  "=Dell",
  "ByName=Dell Latitude",
  "ByNickname=Laptop",
  "ByBarCode=5901234567890",
  "BySerialNumber=DL-5540-001",
];

describe("GET /api/items", () => {
  it("returns items", async () => {
    const response = await request(app).get("/api/items");

    const items = response.body;

    expect(response.status).toBe(200);
    expect(items).toHaveLength(4);
    expect(items).toEqual(expect.arrayContaining(itemsData));
  });
});

describe(
  "GET /api/items?search" +
    searchParameters[1] +
    "&search" +
    searchParameters[2],
  () => {
    it("returns 400 for too many params", async () => {
      const response = await request(app).get(
        "/api/items?search" +
          searchParameters[1] +
          "&search" +
          searchParameters[2],
      );

      expect(response.status).toBe(400);
    });
  },
);

searchParameters.forEach((parameter) => {
  describe("GET /api/items?search" + parameter.trim(), () => {
    it("returns searched item", async () => {
      const response = await request(app).get("/api/items?search" + parameter);

      const items = response.body;

      expect(response.status).toBe(200);
      expect(items).toEqual(expect.arrayContaining([itemsData[0]]));
    });
  });
});

describe("GET /api/items/1", () => {
  it("returns item with given id", async () => {
    const response = await request(app).get("/api/items/1");

    const items = response.body;

    expect(response.status).toBe(200);
    expect([items]).toHaveLength(1);
    expect(items).toEqual(itemsData[0]);
  });
});

describe("GET /api/items/999999", () => {
  it("returns 404 not found", async () => {
    const response = await request(app).get("/api/items/999999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: "Item not found.",
    });
  });
});

describe("GET /api/items/abc", () => {
  it("returns 400 due to invalid ID", async () => {
    const response = await request(app).get("/api/items/abc");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "The ID is invalid. ID must be integer.",
    });
  });
});

describe("POST /api/items - valid item", () => {
  it("creates the item with its location", async () => {
    const [locationId] = await createLocations(["I1"]);

    const response = await request(app)
      .post("/api/items")
      .send({
        name: "Lenovo ThinkPad T14 I1",
        barcode: "5901234567894",
        price: 1299.9,
        serialNumber: "LTP-T14-001",
        unit: "pcs",
        manufacturerId: 1,
        deviceTypeId: 1,
        nicknames: ["ThinkPad", "T14"],
        locations: [{ locationId: Number(locationId), quantity: 5 }],
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: "The item was succesfully created.",
    });

    const item = await findItemByName("Lenovo ThinkPad T14 I1");
    expect(item.locations).toEqual([
      {
        locationId: Number(locationId),
        warehouseId: 2,
        shelfRow: "I1",
        shelfBay: "1",
        shelfLocation: "1",
        quantity: 5,
      },
    ]);
  });
});

describe("POST /api/items - missing item name", () => {
  it("returns 400 when item name is missing", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        barcode: "5901234567894",
        unit: "pcs",
        locations: [{ locationId: 1, quantity: 5 }],
      });

    expect(response.status).toBe(400);
  });
});

describe("POST /api/items - multiple locations", () => {
  it("creates the item with all its locations", async () => {
    const [first, second] = await createLocations(["I2", "I3"]);

    const response = await request(app)
      .post("/api/items")
      .send({
        name: "Wireless AP I2",
        unit: "pcs",
        locations: [
          { locationId: Number(first), quantity: 5 },
          { locationId: Number(second) },
        ],
      });

    expect(response.status).toBe(201);

    const item = await findItemByName("Wireless AP I2");
    expect(item.locations).toMatchObject([
      { locationId: Number(first), shelfRow: "I2", quantity: 5 },
      { locationId: Number(second), shelfRow: "I3", quantity: null },
    ]);
  });
});

describe("POST /api/items - without locations", () => {
  it("creates the item when locations are omitted", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({ name: "Unplaced item I4" });

    expect(response.status).toBe(201);

    const item = await findItemByName("Unplaced item I4");
    expect(item.locations).toEqual([]);
  });

  it("creates the item when locations is an empty array", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({ name: "Unplaced item I5", locations: [] });

    expect(response.status).toBe(201);

    const item = await findItemByName("Unplaced item I5");
    expect(item.locations).toEqual([]);
  });
});

describe("POST /api/items - invalid locations", () => {
  it("returns 400 when locations is not an array", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({ name: "Invalid I6", locations: { locationId: 1 } });

    expect(response.status).toBe(400);
  });

  it("returns 400 when locationId is missing", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({ name: "Invalid I7", locations: [{ quantity: 5 }] });

    expect(response.status).toBe(400);
  });

  it("returns 400 when the old location format is sent", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        name: "Invalid I8",
        locations: [
          { warehouseId: 1, shelfRow: "A", shelfBay: "1", shelfLocation: "1" },
        ],
      });

    expect(response.status).toBe(400);
  });

  it("returns 400 when quantity is not a number", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        name: "Invalid I9",
        locations: [{ locationId: 1, quantity: "5" }],
      });

    expect(response.status).toBe(400);
  });

  it("returns 400 when a location is listed twice", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        name: "Invalid I10",
        locations: [{ locationId: 1 }, { locationId: 1 }],
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("index 1");
  });

  it("returns 400 when a location does not exist", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        name: "Invalid I11",
        locations: [{ locationId: 1 }, { locationId: 999999 }],
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("index 1");

    const search = await request(app).get(
      "/api/items?searchByName=Invalid I11",
    );
    expect(search.body).toEqual([]);
  });
});

describe("PATCH /api/items/:id - change price", () => {
  it("updates and returns the changed price", async () => {
    const response = await request(app).patch("/api/items/1").send({
      price: 129.9,
    });

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      price: 129.9,
    });
  });
});

describe("PATCH /api/items/:id - clear optional field", () => {
  it("clears the barcode", async () => {
    const response = await request(app).patch("/api/items/1").send({
      barcode: null,
    });

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      barcode: null,
    });
  });
});

describe("PATCH /api/items/:id - change name", () => {
  it("updates and returns the changed name", async () => {
    const response = await request(app).patch("/api/items/1").send({
      name: "Dell Latitude 5540 Laptop",
    });

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      name: "Dell Latitude 5540 Laptop",
    });
  });
});

describe("PATCH /api/items/:id - invalid ID", () => {
  it("returns 400 when the ID is not an integer", async () => {
    const response = await request(app).patch("/api/items/abc").send({
      price: 129.9,
    });

    expect(response.status).toBe(400);
  });
});

describe("PATCH /api/items/:id - item not found", () => {
  it("returns 404 when the item does not exist", async () => {
    const response = await request(app).patch("/api/items/999999").send({
      price: 129.9,
    });

    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/items/:id - existing item", () => {
  it("deletes the item", async () => {
    const response = await request(app).delete("/api/items/1");

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
  });
});

describe("DELETE /api/items/:id - item not found", () => {
  it("returns 404 when the item does not exist", async () => {
    const response = await request(app).delete("/api/items/999999");

    expect(response.status).toBe(404);
  });
});

describe("PATCH /api/items/:id - locations", () => {
  async function createItem(name: string, locations: unknown[]) {
    await request(app).post("/api/items").send({ name, locations });
    return findItemByName(name);
  }

  it("replaces the whole location list", async () => {
    const [a, b, c] = await createLocations(["I12", "I13", "I14"]);
    const item = await createItem("Patch item I12", [
      { locationId: Number(a), quantity: 1 },
      { locationId: Number(b), quantity: 2 },
    ]);

    const response = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({
        locations: [
          { locationId: Number(b), quantity: 7 },
          { locationId: Number(c), quantity: 3 },
        ],
      });

    expect(response.status).toBe(200);

    const updated = await findItemByName("Patch item I12");
    expect(updated.locations).toMatchObject([
      { locationId: Number(b), quantity: 7 },
      { locationId: Number(c), quantity: 3 },
    ]);
  });

  it("removes all locations with an empty array", async () => {
    const [a] = await createLocations(["I15"]);
    const item = await createItem("Patch item I15", [
      { locationId: Number(a), quantity: 1 },
    ]);

    const response = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({ locations: [] });

    expect(response.status).toBe(200);

    const updated = await findItemByName("Patch item I15");
    expect(updated.locations).toEqual([]);
  });

  it("keeps locations when the field is not sent", async () => {
    const [a] = await createLocations(["I16"]);
    const item = await createItem("Patch item I16", [
      { locationId: Number(a), quantity: 4 },
    ]);

    const response = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({ unit: "pcs" });

    expect(response.status).toBe(200);

    const updated = await findItemByName("Patch item I16");
    expect(updated.locations).toMatchObject([
      { locationId: Number(a), quantity: 4 },
    ]);
  });

  it("returns 400 and changes nothing when a location does not exist", async () => {
    const [a] = await createLocations(["I17"]);
    const item = await createItem("Patch item I17", [
      { locationId: Number(a), quantity: 1 },
    ]);

    const response = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({ locations: [{ locationId: 999999 }] });

    expect(response.status).toBe(400);

    const unchanged = await findItemByName("Patch item I17");
    expect(unchanged.locations).toMatchObject([
      { locationId: Number(a), quantity: 1 },
    ]);
  });

  it("returns 400 when locations is not an array", async () => {
    const item = await createItem("Patch item I18", []);

    const response = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({ locations: { new: { locationId: 1 } } });

    expect(response.status).toBe(400);
  });

  it("returns 400 when a location is listed twice", async () => {
    const item = await createItem("Patch item I19", []);

    const response = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({ locations: [{ locationId: 1 }, { locationId: 1 }] });

    expect(response.status).toBe(400);
  });
});
