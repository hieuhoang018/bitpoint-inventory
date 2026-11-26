import { Router, type Request, type Response } from "express";
import { pool } from "../database/db.js";
import { isValidId } from "../common/common.js";
import { log } from "node:console";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    log("Executing manufacturer GET query for all manufacturers");
    const result = await pool.query("SELECT * FROM manufacturer");

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req: Request<{id: string}>, res: Response) => {
  const id = req.params.id;

  // validate id
  if (!isValidId(id)) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be integer." });
  }

  try {
    log(`Executing manufacturer GET query for manufacturer ID ${id}`);
    const result = await pool.query(
      "SELECT * FROM manufacturer WHERE manufacturer_id = $1",
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Manufacturer not found." });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
});

router.post("/", async (req: Request, res: Response) => {
  const { name } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Name data is invalid or missing." });
  }

  const client = await pool.connect();
  try {
    const existingManufacturer = await client.query(
      "SELECT * FROM manufacturer WHERE name = $1", [name]
    )
    if (existingManufacturer.rows.length !== 0) {
      return res.status(400).json({
        error: "Manufacturer with this name already exists."
      });
    }
    log(`Inserting new manufacturer ${name} to database.`);
    const result = await client.query("INSERT INTO manufacturer (name) VALUES ($1) RETURNING manufacturer_id, name", [name]);

    res
      .status(201)
      .json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

router.patch("/:id", async (req: Request<{id: string, name: string}>, res: Response) => {
  const { id } = req.params;
  const { name } = req.body;

   log(`Updating manufacturer name for ID ${id} to ${name}`);

  // validate ID
  if (!isValidId(id)) {
    return res.status(400).json({
      error: "The ID is invalid. ID must be integer.",
    });
  }

  const client = await pool.connect();

  try {
    // check whether exists
    const existingItem = await client.query(
      "SELECT * FROM manufacturer WHERE manufacturer_id = $1",
      [id],
    );

    if (existingItem.rows.length === 0) {
      return res.status(404).json({
        error: "No manufacturer exists with the specified ID.",
      });
    }

    await client.query(
      "UPDATE manufacturer SET name = $1 WHERE manufacturer_id = $2",
      [name, id],
    );

    return res.status(200).json({
      message: "The manufacturer was successfully updated.",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Internal server error",
    });
  } finally {
    client.release();
  }
});

router.delete("/:id", async (req: Request<{id: string}>, res: Response) => {
  const id = req.params.id;

  log(`Deleting manufacturer with ID ${id}`);

  if (!isValidId(id)) {
    return res.status(400).json({
      error: "The ID is invalid. ID must be integer.",
    });
  }

  const client = await pool.connect();
  try {
    // check if exists
    const itemResult = await client.query(
      "SELECT manufacturer_id FROM manufacturer WHERE manufacturer_id = $1",
      [id],
    );

    if (itemResult.rowCount === 0) {
      return res.status(404).json({
        error: "No manufacturer exists with the specified ID.",
      });
    }

    // delete manufacturer
    await client.query("DELETE FROM manufacturer WHERE manufacturer_id = $1", [
      id,
    ]);

    return res
      .status(204)
      .json({ message: "The manufacturer was successfully deleted." });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "23503"
    ) {
      return res.status(409).json({
        error: "Cannot delete manufacturer because it is referenced by existing items.",
      });
    }

    console.error(error);

    return res.status(500).json({
      error: "Internal server error",
    });
  } finally {
    client.release();
  }
});

export default router;
