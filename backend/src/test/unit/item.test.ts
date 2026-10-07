import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { itemsData } from "./data/item_test_data.js";

const searchParameters = [
    "", 
    "ByName=Dell Latitude", 
    "ByNickname=Laptop", 
    "ByBarCode=5901234567890", 
    "BySerialNumber=DL-5540-001"
]

describe("GET /api/items", () => {
    it("returns items", async () => {
        const response = await request(app)
            .get("/api/items");
        
        const items = response.rows;
        
        expect(response.status).toBe(200);
        expect(items).toHaveLength(4);
        expect(items).toEqual(expect.arrayContaining(itemsData));
    });
});

describe("GET /api/items?search" + searchParameters[1] + "&search" + searchParameters[2], () => {
    it("returns 400 for too many params", async () => {
        const response = await request(app)
            .get("/api/items?search" + searchParameters[1] + "&search" + searchParameters[2]);
        
        expect(response.status).toBe(400);
    });
});

searchParameters.forEach(parameter => {
    describe("GET /api/items?search" + parameter, () => {
        it("returns searched item", async () => {
            const response = await request(app)
                .get("/api/items?search" + parameter);
            
            const items = response.rows;
            
            expect(response.status).toBe(200);
            expect(items).toHaveLength(1);
            expect(items).toEqual(expect.arrayContaining(itemsData[0]));
        });
    });
});


describe("GET /api/items/1", () => {
    it("returns item with given id", async () => {
        const response = await request(app)
            .get("/api/items/1");
        
        const items = response.rows; 

        expect(response.status).toBe(200);
        expect(items).toHaveLength(1);
        expect(items).toEqual(itemsData[0]);
    });
});

describe("GET /api/items/999999", () => {
    it("returns 404 not found", async () => {
        const response = await request(app)
            .get("/api/items/124");
        
        const items = response.rows; 
        
        expect(response.status).toBe(404);
        expect(items).toBeNullable();
    });
});

describe("GET /api/items/abc", () => {
    it("returns 400 due to invalid ID", async () => {
        const response = await request(app)
            .get("/api/items/abc");
        
        const items = response.rows; 
        
        expect(response.status).toBe(400);
        expect(items).toBeNullable();
    });
});

describe("POST /api/items - valid item", () => {
    it("creates and returns the item", async () => {
        const newItem = {
            name: "Lenovo ThinkPad T14",
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    warehouseId: 1,
                    shelfRow: "A",
                    shelfBay: 3,
                    shelfLocation: 2,
                    quantity: 5
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(201);

        expect(response.body).toMatchObject({
            itemId: expect.any(Number),
            name: newItem.name,
            barcode: newItem.barcode,
            price: newItem.price,
            serialNumber: newItem.serialNumber,
            unit: newItem.unit,
            nicknames: newItem.nicknames,
            locations: newItem.locations
        });
    });
});

describe("POST /api/items - missing item name", () => {
    it("returns 400 when item name is missing", async () => {
        const newItem = {
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    warehouseId: 1,
                    shelfRow: "A",
                    shelfBay: 3,
                    shelfLocation: 2,
                    quantity: 5
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(400);
    });
});

describe("POST /api/items - missing warehouse", () => {
    it("returns 400 when warehouse is missing", async () => {
        const newItem = {
            name: "Lenovo ThinkPad T14",
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    shelfRow: "A",
                    shelfBay: 3,
                    shelfLocation: 2,
                    quantity: 5
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(400);
    });
});

describe("POST /api/items - missing shelf row", () => {
    it("returns 400 when shelf row is missing", async () => {
        const newItem = {
            name: "Lenovo ThinkPad T14",
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    warehouseId: 1,
                    shelfBay: 3,
                    shelfLocation: 2,
                    quantity: 5
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(400);
    });
});

describe("POST /api/items - missing shelf bay", () => {
    it("returns 400 when shelf bay is missing", async () => {
        const newItem = {
            name: "Lenovo ThinkPad T14",
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    warehouseId: 1,
                    shelfRow: "A",
                    shelfLocation: 2,
                    quantity: 5
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(400);
    });
});

describe("POST /api/items - missing shelf location", () => {
    it("returns 400 when shelf location is missing", async () => {
        const newItem = {
            name: "Lenovo ThinkPad T14",
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    warehouseId: 1,
                    shelfRow: "A",
                    shelfBay: 3,
                    quantity: 5
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(400);
    });
});

describe("POST /api/items - multiple locations", () => {
    it("creates and returns the item with multiple locations", async () => {
        const newItem = {
            name: "Lenovo ThinkPad T14",
            barcode: "5901234567894",
            price: 1299.90,
            serialNumber: "LTP-T14-001",
            unit: "pcs",
            nicknames: [
                "ThinkPad",
                "T14"
            ],
            locations: [
                {
                    warehouseId: 1,
                    shelfRow: "A",
                    shelfBay: 3,
                    shelfLocation: 2,
                    quantity: 5
                },
                {
                    warehouseId: 2,
                    shelfRow: "B",
                    shelfBay: 1,
                    shelfLocation: 4,
                    quantity: 3
                }
            ]
        };

        const response = await request(app)
            .post("/api/items")
            .send(newItem);

        expect(response.status).toBe(201);

        expect(response.body).toMatchObject({
            itemId: expect.any(Number),
            name: newItem.name,
            barcode: newItem.barcode,
            price: newItem.price,
            serialNumber: newItem.serialNumber,
            unit: newItem.unit,
            nicknames: newItem.nicknames,
            locations: newItem.locations
        });
    });
});

describe("PATCH /api/items/:id - change price", () => {
    it("updates and returns the changed price", async () => {
        const response = await request(app)
            .patch("/api/items/1")
            .send({
                price: 129.90
            });

        expect(response.status).toBe(200);

        expect(response.body).toMatchObject({
            price: 129.90
        });
    });
});

describe("PATCH /api/items/:id - clear optional field", () => {
    it("clears the barcode", async () => {
        const response = await request(app)
            .patch("/api/items/1")
            .send({
                barcode: null
            });

        expect(response.status).toBe(200);

        expect(response.body).toMatchObject({
            barcode: null
        });
    });
});

describe("PATCH /api/items/:id - change name", () => {
    it("updates and returns the changed name", async () => {
        const response = await request(app)
            .patch("/api/items/1")
            .send({
                name: "Dell Latitude 5540 Laptop"
            });

        expect(response.status).toBe(200);

        expect(response.body).toMatchObject({
            name: "Dell Latitude 5540 Laptop"
        });
    });
});

describe("PATCH /api/items/:id - invalid ID", () => {
    it("returns 400 when the ID is not an integer", async () => {
        const response = await request(app)
            .patch("/api/items/abc")
            .send({
                price: 129.90
            });

        expect(response.status).toBe(400);
    });
});

describe("PATCH /api/items/:id - item not found", () => {
    it("returns 404 when the item does not exist", async () => {
        const response = await request(app)
            .patch("/api/items/999999")
            .send({
                price: 129.90
            });

        expect(response.status).toBe(404);
    });
});

describe("DELETE /api/items/:id - existing item", () => {
    it("deletes the item", async () => {
        const response = await request(app)
            .delete("/api/items/1");

        expect(response.status).toBe(204);
        expect(response.body).toEqual({});
    });
});

describe("DELETE /api/items/:id - item not found", () => {
    it("returns 404 when the item does not exist", async () => {
        const response = await request(app)
            .delete("/api/items/999999");

        expect(response.status).toBe(404);
    });
});

