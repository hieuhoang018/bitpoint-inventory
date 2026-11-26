import { Router, type Request, type Response } from "express";
import { pool } from "../database/db.js";
import { isValidId, parsePagination } from "../common/common.js";
import { log } from "node:console";

const router = Router();

// Selects warehouse and counts the nr. of unique item ID's in that warehouse.
const WAREHOUSE_SELECT = `
  SELECT w.warehouse_id::text AS id,
         w.name,
         w.location,
         (SELECT COUNT(DISTINCT il.item_id)::text
          FROM item_location il
          WHERE il.warehouse_id = w.warehouse_id) AS "itemCount"
  FROM warehouse w
`;

const intMax = 9223372036854775807n; // max value for POSTGRES BIGINT

// Gets all warehouses, optionally paginated with ?page=&limit=
router.get("/", async (req: Request, res: Response) => {
  const paginationResult = parsePagination(req.query);
  if (!paginationResult.ok) {
    return res.status(400).json({ error: paginationResult.error });
  }
  const { pagination } = paginationResult;

  try {
    if (!pagination) {
      const result = await pool.query(
        `${WAREHOUSE_SELECT} ORDER BY w.warehouse_id`,
      );
      return res.status(200).json(result.rows);
    }

    log("Executing warehouses GET for all warehouses");
    const [result, countResult] = await Promise.all([
      pool.query(
        `${WAREHOUSE_SELECT} ORDER BY w.warehouse_id LIMIT $1 OFFSET $2`,
        [pagination.limit, pagination.offset],
      ),
      pool.query("SELECT COUNT(*)::int AS total FROM warehouse"),
    ]);

    res.set("X-Total-Count", String(countResult.rows[0].total));
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// get warehouse info by id
router.get("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);

  //Check that ID is non zero starting integer and within limits of POSTGRES BIGINT.
  if (!isValidId(id) || BigInt(id) > intMax) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be integer." });
  }

  try {
    log(`Executing GET for warehouse with id ${id}`);
    const result = await pool.query(
      `${WAREHOUSE_SELECT} WHERE w.warehouse_id = $1`,
      [id],
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ error: "No warehouse exists with this ID." });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// update warehouse name/location by id. At least one of the two fields must be given. If a field is given, it must be a non-empty string.
router.patch("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);

  if (!isValidId(id) || BigInt(id) > intMax) {
    return res.status(400).json({
      error:
        "The ID is invalid (ID must be an integer), or a required field (name or location) is set to null.",
    });
  }

  const { name, location } = req.body ?? {};

  // at least one field must be given
  if (name === undefined && location === undefined) {
    return res.status(400).json({ error: "Nothing to update." });
  }

  // a field that is given must be a non-empty string (null is rejected too).
  if (name !== undefined && (typeof name !== "string" || !name.trim())) {
    return res.status(400).json({
      error:
        "The ID is invalid (ID must be an integer), or a required field (name or location) is set to null.",
    });
  }
  if (
    location !== undefined &&
    (typeof location !== "string" || !location.trim())
  ) {
    return res.status(400).json({
      error:
        "The ID is invalid (ID must be an integer), or a required field (name or location) is set to null.",
    });
  }

  try {
    log(`Updating warehouse name or location with ID ${id}`);
    const result = await pool.query(
      `UPDATE warehouse
       SET name = COALESCE($1, name),
           location = COALESCE($2, location)
       WHERE warehouse_id = $3
       RETURNING warehouse_id, name, location`,
      [name?.trim() ?? null, location?.trim() ?? null, id],
    );

    if (result.rowCount === 0) {
      return res
        .status(404)
        .json({ error: "No warehouse exists with the specified ID." });
    }

    res.status(200).json({ message: "The warehouse was succesfully updated." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// create a new warehouse
router.post("/", async (req: Request, res: Response) => {
  const { name, location } = req.body ?? {};
  // check mandatory info (both name and loc aswell as non-empty strings)
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof location !== "string" ||
    !location.trim()
  ) {
    return res
      .status(400)
      .json({ error: "Required data is missing or invalid." });
  }
  const client = await pool.connect();

  // add the information to the database
  try {
    await client.query("BEGIN");

    log(`Inserting a new warehouse (${name} in ${location}) to database`);
    // create the warehouse
    const result = await client.query(
      `INSERT INTO warehouse (name, location)
       VALUES ($1, $2)
       RETURNING warehouse_id`,
      [name.trim(), location.trim()],
    );
    await client.query("COMMIT");
    res.status(201).json({
      message: "Warehouse created.",
      warehouseId: result.rows[0].warehouse_id,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!isValidId(id) || BigInt(id) > intMax) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be an integer." });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // check if warehouse exists, return 404 if not
    const warehouseResult = await client.query(
      "SELECT warehouse_id FROM warehouse WHERE warehouse_id = $1",
      [id],
    );

    if (warehouseResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        error: "No warehouse exists with the specified ID.",
      });
    }

    // delete warehouse
    log(`Deleting a warehouse with ID ${id}`);
    await client.query("DELETE FROM warehouse WHERE warehouse_id = $1", [id]);

    await client.query("COMMIT");
    return (
      res
        // API doc says to return with message and 204, but 204 is "no content"
        .status(204)
        .json({ message: "The item was successfully deleted." })
    );

    // Check if the DB has references to the warehouse, as POSTGRES doenst allow deletion if
    // it has references.
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (e) {
      console.error(e);
    }

    if ((error as { code?: string }).code === "23503") {
      return res.status(409).json({
        error:
          "The warehouse cannot be deleted because it still has items stored in it.",
      });
    }
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

export default router;
