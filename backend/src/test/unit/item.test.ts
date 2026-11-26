import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { itemsData } from "./data/item_test_data.js";
import { resetTestDatabase } from "../../scripts/reset_test_db.js";

beforeAll(async () => {
  await resetTestDatabase();
});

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

describe("GET /api/items with pagination", () => {
  it("returns the requested page and total count", async () => {
    const response = await request(app).get("/api/items?page=2&limit=3");

    expect(response.status).toBe(200);
    expect(response.headers["x-total-count"]).toBe("4");
    expect(response.body).toEqual([itemsData[3]]);
  });

  it("returns an empty page past the end", async () => {
    const response = await request(app).get("/api/items?page=5&limit=3");

    expect(response.status).toBe(200);
    expect(response.headers["x-total-count"]).toBe("4");
    expect(response.body).toEqual([]);
  });

  it("counts only matching items when combined with search", async () => {
    const response = await request(app).get(
      "/api/items?searchByName=Dell&page=1&limit=1",
    );

    expect(response.status).toBe(200);
    expect(response.headers["x-total-count"]).toBe("1");
    expect(response.body).toEqual([itemsData[0]]);
  });

  it("does not set the total header without pagination", async () => {
    const response = await request(app).get("/api/items");

    expect(response.headers["x-total-count"]).toBeUndefined();
  });

  it.each(["page=0", "limit=101", "page=abc"])(
    "returns 400 for %s",
    async (query) => {
      const response = await request(app).get("/api/items?" + query);

      expect(response.status).toBe(400);
    },
  );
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
  it("creates and returns the item", async () => {
    const newItem = {
      name: "Dell ThinkPad T14",
      barcode: "5901234567894",
      price: 1299.9,
      serialNumber: "LTP-T14-001",
      unit: "pcs",
      manufacturerId: 1,
      deviceTypeId: 1,
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          id: 6,
          warehouseId: 1,
          shelfRow: "A",
          shelfBay: "3",
          shelfLocation: "2",
          quantity: 5,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Successfully created 1 item(s).");
    expect(response.body.itemIds).toHaveLength(1);
  });
});

describe("POST /api/items - missing item name", () => {
  it("returns 400 when item name is missing", async () => {
    const newItem = {
      barcode: "5901234567894",
      price: 1299.9,
      serialNumber: "LTP-T14-001",
      unit: "pcs",
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          warehouseId: 1,
          shelfRow: "A",
          shelfBay: "3",
          shelfLocation: "2",
          quantity: 5,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/items - missing warehouse", () => {
  it("returns 400 when warehouse is missing", async () => {
    const newItem = {
      name: "Lenovo ThinkPad T14",
      barcode: "5901234567894",
      price: 1299.9,
      serialNumber: "LTP-T14-001",
      unit: "pcs",
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          shelfRow: "A",
          shelfBay: "3",
          shelfLocation: "2",
          quantity: 5,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/items - missing shelf row", () => {
  it("returns 400 when shelf row is missing", async () => {
    const newItem = {
      name: "Lenovo ThinkPad T14",
      barcode: "5901234567894",
      price: 1299.9,
      serialNumber: "LTP-T14-001",
      unit: "pcs",
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          warehouseId: 1,
          shelfBay: "3",
          shelfLocation: "2",
          quantity: 5,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/items - missing shelf bay", () => {
  it("returns 400 when shelf bay is missing", async () => {
    const newItem = {
      name: "Lenovo ThinkPad T14",
      barcode: "5901234567894",
      price: 1299.9,
      serialNumber: "LTP-T14-001",
      unit: "pcs",
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          warehouseId: 1,
          shelfRow: "A",
          shelfLocation: "2",
          quantity: 5,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/items - missing shelf location", () => {
  it("returns 400 when shelf location is missing", async () => {
    const newItem = {
      name: "Lenovo ThinkPad T14",
      barcode: "5901234567894",
      price: 1299.9,
      serialNumber: "LTP-T14-001",
      unit: "pcs",
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          warehouseId: 1,
          shelfRow: "A",
          shelfBay: "3",
          quantity: 5,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(400);
  });
});

describe("POST /api/items - multiple locations", () => {
  it("creates and returns the item with multiple locations", async () => {
    const newItem = {
      name: "Dell ThinkPad T14",
      barcode: "5901234567894",
      price: 1299.9,
      unit: "pcs",
      nicknames: ["ThinkPad", "T14"],
      locations: [
        {
          id: 7,
          warehouseId: 1,
          shelfRow: "A",
          shelfBay: "3",
          shelfLocation: "2",
          quantity: 5,
        },
        {
          id: 8,
          warehouseId: 2,
          shelfRow: "B",
          shelfBay: "1",
          shelfLocation: "4",
          quantity: 3,
        },
      ],
    };

    const response = await request(app).post("/api/items").send(newItem);

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Successfully created 1 item(s).");
    expect(response.body.itemIds).toHaveLength(1);
  });
});

describe("POST /api/items - multiple copies", () => {
  it("creates the requested number of items", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({ name: "USB-C Cable", unit: "pcs", copies: 3 });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Successfully created 3 item(s).");
    expect(response.body.itemIds).toHaveLength(3);
    expect(new Set(response.body.itemIds).size).toBe(3);
  });

  it("returns 400 when a serial number is given", async () => {
    const response = await request(app).post("/api/items").send({
      name: "Dell ThinkPad T14",
      serialNumber: "LTP-T14-COPY",
      manufacturerId: 1,
      deviceTypeId: 1,
      copies: 3,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Serial numbers cannot be provided when creating multiple copies.",
    });
  });

  it("returns 400 when images are uploaded", async () => {
    const response = await request(app)
      .post("/api/items")
      .field("name", "USB-C Cable")
      .field("copies", "3")
      .attach("images", Buffer.from("fake image"), {
        filename: "cable.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Image uploads are not allowed when creating multiple copies.",
    });
  });

  it("returns 400 when a location quantity is above 1", async () => {
    const response = await request(app)
      .post("/api/items")
      .send({
        name: "USB-C Cable",
        copies: 3,
        locations: JSON.stringify([
          {
            warehouseId: 1,
            shelfRow: "A",
            shelfBay: "3",
            shelfLocation: "2",
            quantity: 5,
          },
        ]),
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error:
        "Location quantity must be 1 or omitted when creating multiple copies.",
    });
  });

  it.each([0, 101, "abc"])("returns 400 for copies=%s", async (copies) => {
    const response = await request(app)
      .post("/api/items")
      .send({ name: "USB-C Cable", copies });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Copies must be an integer between 1 and 100.",
    });
  });
});

describe("PATCH /api/items/:id - change price", () => {
  it("updates and returns the changed price", async () => {
    const response = await request(app).patch("/api/items/1").send({
      price: 129.9,
    });

    expect(response.status).toBe(200);

    expect(response.body).toMatchObject({
      message: "The item was successfully updated.",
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
      message: "The item was successfully updated.",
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
      message: "The item was successfully updated.",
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
