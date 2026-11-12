import { Router } from "express";
import { pool } from "../database/db.js";

const router = Router();
// Table names are fixed here, never taken from request input.
for (const [path, table] of [
  ["manufacturers", "manufacturer"],
  ["device-types", "device_type"],
] as const) {
  router.get(`/${path}`, async (_req, res) => {
    try {
      const result = await pool.query(
        `SELECT id::text AS id, name FROM ${table} ORDER BY lower(name), id`,
      );
      res.json(result.rows);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  });
  router.post(`/${path}`, async (req, res) => {
    const name: unknown = req.body?.name;
    if (typeof name !== "string" || !name.trim()) {
      res.status(400).json({ error: "Name is required." });
      return;
    }
    try {
      const result = await pool.query(
        `INSERT INTO ${table} (name) VALUES ($1) RETURNING id::text AS id, name`,
        [name.trim()],
      );
      res.status(201).json(result.rows[0]);
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        res.status(409).json({ error: "This name already exists." });
        return;
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
export default router;
