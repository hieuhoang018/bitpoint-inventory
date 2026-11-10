import { Router, type Request, type Response } from "express";
import { pool } from "../database/db.js";
import { isValidId } from "../common/common.js";

const router = Router();

const intMax = 9223372036854775807n; // max value for POSTGRES BIGINT

// shelf fields that make up a location, API name -> column name
const shelfFields: Record<string, string> = {
  shelfRow: "shelf_row",
  shelfBay: "shelf_bay",
  shelfLocation: "shelf_location",
};

// selects locations and counts how many items are stored in each
const LOCATION_SELECT = `
  SELECT sl.location_id::text AS id,
         sl.warehouse_id::text AS "warehouseId",
         sl.shelf_row AS "shelfRow",
         sl.shelf_bay AS "shelfBay",
         sl.shelf_location AS "shelfLocation",
         (SELECT COUNT(*)::text
          FROM item_location il
          WHERE il.location_id = sl.location_id) AS "itemCount"
  FROM storage_location sl
`;

// path ID must be a positive integer within POSTGRES BIGINT
function isValidPathId(id: string): boolean {
  return isValidId(id) && BigInt(id) <= intMax;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// get all locations, optionally only those in one warehouse
router.get("/", async (req: Request, res: Response) => {
  const { warehouseId } = req.query;

  if (
    warehouseId !== undefined &&
    (typeof warehouseId !== "string" || !isValidPathId(warehouseId))
  ) {
    return res
      .status(400)
      .json({ error: "The warehouse ID is invalid. ID must be integer." });
  }

  try {
    const result =
      warehouseId === undefined
        ? await pool.query(`${LOCATION_SELECT} ORDER BY sl.location_id`)
        : await pool.query(
            `${LOCATION_SELECT} WHERE sl.warehouse_id = $1 ORDER BY sl.location_id`,
            [warehouseId],
          );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// get location by id
router.get("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);

  if (!isValidPathId(id)) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be integer." });
  }

  try {
    const result = await pool.query(
      `${LOCATION_SELECT} WHERE sl.location_id = $1`,
      [id],
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ error: "No location exists with this ID." });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// create one or more locations, all or nothing
// body: [{ warehouseId, shelfRow, shelfBay, shelfLocation }, ...]
router.post("/", async (req: Request, res: Response) => {
  const entries: unknown = req.body;

  if (!Array.isArray(entries) || entries.length === 0) {
    return res
      .status(400)
      .json({ error: "The request body must be a non-empty array." });
  }

  // validate every entry before touching the database
  const seen = new Set<string>();
  const locations: {
    warehouseId: number;
    shelfRow: string;
    shelfBay: string;
    shelfLocation: string;
  }[] = [];

  for (const [index, entry] of entries.entries()) {
    const { warehouseId, shelfRow, shelfBay, shelfLocation } = (entry ??
      {}) as Record<string, unknown>;

    if (
      typeof warehouseId !== "number" ||
      !Number.isSafeInteger(warehouseId) ||
      warehouseId < 1 ||
      !isNonEmptyString(shelfRow) ||
      !isNonEmptyString(shelfBay) ||
      !isNonEmptyString(shelfLocation)
    ) {
      return res.status(400).json({
        error: `Location at index ${index} is invalid. warehouseId must be a positive integer and shelf fields must be non-empty strings.`,
      });
    }

    const location = {
      warehouseId,
      shelfRow: shelfRow.trim(),
      shelfBay: shelfBay.trim(),
      shelfLocation: shelfLocation.trim(),
    };

    // same position listed twice in one request
    const key = JSON.stringify(Object.values(location));
    if (seen.has(key)) {
      return res.status(409).json({
        error: `Location at index ${index} is listed more than once.`,
      });
    }
    seen.add(key);

    locations.push(location);
  }

  // check that every referenced warehouse exists
  const warehouseIds = [...new Set(locations.map((l) => l.warehouseId))];
  try {
    const existing = await pool.query(
      "SELECT warehouse_id FROM warehouse WHERE warehouse_id = ANY($1::bigint[])",
      [warehouseIds],
    );
    const existingIds = new Set(
      existing.rows.map((row) => Number(row.warehouse_id)),
    );
    const missingIndex = locations.findIndex(
      (l) => !existingIds.has(l.warehouseId),
    );
    if (missingIndex !== -1) {
      return res.status(400).json({
        error: `Location at index ${missingIndex} refers to a warehouse that does not exist.`,
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }

  const client = await pool.connect();
  let index = 0;

  try {
    await client.query("BEGIN");

    const locationIds: string[] = [];
    for (; index < locations.length; index++) {
      const l = locations[index];
      const result = await client.query(
        `INSERT INTO storage_location (warehouse_id, shelf_row, shelf_bay, shelf_location)
         VALUES ($1, $2, $3, $4)
         RETURNING location_id::text`,
        [l.warehouseId, l.shelfRow, l.shelfBay, l.shelfLocation],
      );
      locationIds.push(result.rows[0].location_id);
    }

    await client.query("COMMIT");
    return res.status(201).json({ locationIds });
  } catch (error) {
    await client.query("ROLLBACK");

    // unique_storage_location violated: position already exists
    if ((error as { code?: string }).code === "23505") {
      return res.status(409).json({
        error: `Location at index ${index} already exists.`,
      });
    }

    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

// rename a location's shelf fields; locations cannot move between warehouses
router.patch("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);

  if (!isValidPathId(id)) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be integer." });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;

  if ("warehouseId" in body) {
    return res.status(400).json({
      error: "A location cannot be moved to another warehouse.",
    });
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  for (const [field, value] of Object.entries(body)) {
    if (!(field in shelfFields)) {
      return res.status(400).json({ error: `Unknown field: ${field}.` });
    }

    if (!isNonEmptyString(value)) {
      return res.status(400).json({
        error: "Shelf fields must be non-empty strings.",
      });
    }

    values.push(value.trim());
    updates.push(`${shelfFields[field]} = $${values.length}`);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: "Nothing to update." });
  }

  values.push(id);

  try {
    const result = await pool.query(
      `UPDATE storage_location
       SET ${updates.join(", ")}
       WHERE location_id = $${values.length}`,
      values,
    );

    if (result.rowCount === 0) {
      return res
        .status(404)
        .json({ error: "No location exists with the specified ID." });
    }

    return res
      .status(200)
      .json({ message: "The location was successfully updated." });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return res.status(409).json({
        error: "Another location with the same position already exists.",
      });
    }

    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// delete a location; blocked while items are stored in it
router.delete("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);

  if (!isValidPathId(id)) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be integer." });
  }

  try {
    const result = await pool.query(
      "DELETE FROM storage_location WHERE location_id = $1",
      [id],
    );

    if (result.rowCount === 0) {
      return res
        .status(404)
        .json({ error: "No location exists with the specified ID." });
    }

    return res.status(204).send();
  } catch (error) {
    // item_location still references this location
    if ((error as { code?: string }).code === "23503") {
      return res.status(409).json({
        error:
          "The location cannot be deleted because it still has items stored in it.",
      });
    }

    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
