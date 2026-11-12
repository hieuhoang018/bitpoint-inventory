import { afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("../../database/db.js", () => ({ pool: { query } }));
import referenceDataRouter from "../../routes/referenceData.js";
const app = express();
app.use(express.json());
app.use("/api", referenceDataRouter);
afterEach(() => vi.resetAllMocks());
for (const path of ["manufacturers", "device-types"])
  describe(path, () => {
    it("lists names with text IDs", async () => {
      query.mockResolvedValue({
        rows: [{ id: "9007199254740993", name: "Example" }],
      });
      const res = await request(app).get(`/api/${path}`);
      expect(res.status).toBe(200);
      expect(res.body[0].id).toBe("9007199254740993");
    });
    it.each([{}, { name: " " }, { name: null }, { name: 123 }])(
      "rejects invalid names %j",
      async (body) => {
        expect(
          (await request(app).post(`/api/${path}`).send(body)).status,
        ).toBe(400);
        expect(query).not.toHaveBeenCalled();
      },
    );
    it("creates with trimmed parameterized input", async () => {
      query.mockResolvedValue({ rows: [{ id: "1", name: "Example" }] });
      const res = await request(app)
        .post(`/api/${path}`)
        .send({ name: " Example " });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ id: "1", name: "Example" });
      expect(query.mock.calls[0][1]).toEqual(["Example"]);
    });
    it("reports duplicate conflicts without exposing SQL", async () => {
      query.mockRejectedValue({ code: "23505", message: "private SQL" });
      const res = await request(app)
        .post(`/api/${path}`)
        .send({ name: "Example" });
      expect(res.status).toBe(409);
      expect(JSON.stringify(res.body)).not.toContain("private SQL");
    });
    it("handles database failures safely", async () => {
      query.mockRejectedValue(new Error("private database details"));
      const res = await request(app).get(`/api/${path}`);
      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Internal server error" });
    });
  });
