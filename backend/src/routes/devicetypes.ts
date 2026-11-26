import { Router, type Request, type Response } from "express";
import { pool } from "../database/db.js";
import { isValidId } from "../common/common.js";
import { log } from "node:console";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    log("Executing device type GET query for all device types");
    const result = await pool.query("SELECT * FROM device_type");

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
    log(`Executing device type GET query for device type ID ${id}`);
    const result = await pool.query(
      "SELECT * FROM device_type WHERE device_type_id = $1",
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Device type not found." });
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
    const existingDevice = await client.query(
      "SELECT * FROM device_type WHERE name = $1", [name]
    )
    if (existingDevice.rows.length !== 0) {
      return res.status(400).json({
        error: "Device type with this name already exists."
      });
    }
    log(`Inserting new device type ${name} to database.`);
    const result = await client.query("INSERT INTO device_type (name) VALUES ($1) RETURNING device_type_id, name" , [name]);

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

  log(`Updating device type name for ID ${id} to ${name}`);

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
      "SELECT * FROM device_type WHERE device_type_id = $1",
      [id],
    );

    if (existingItem.rows.length === 0) {
      return res.status(404).json({
        error: "No device type exists with the specified ID.",
      });
    }

    await client.query(
      "UPDATE device_type SET name = $1 WHERE device_type_id = $2",
      [name, id],
    );

    return res.status(200).json({
      message: "The device type was successfully updated.",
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

  log(`Deleting device type with ID ${id}`);

  if (!isValidId(id)) {
    return res.status(400).json({
      error: "The ID is invalid. ID must be integer.",
    });
  }

  const client = await pool.connect();
  try {
    // check if exists
    const itemResult = await client.query(
      "SELECT device_type_id FROM device_type WHERE device_type_id = $1",
      [id],
    );

    if (itemResult.rowCount === 0) {
      return res.status(404).json({
        error: "No device type exists with the specified ID.",
      });
    }

    // delete device type
    await client.query("DELETE FROM device_type WHERE device_type_id = $1", [
      id,
    ]);

    return res
      .status(204)
      .json({ message: "The device type was successfully deleted." });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "23503"
    ) {
      return res.status(409).json({
        error: "Cannot delete device type because it is referenced by existing items.",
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
