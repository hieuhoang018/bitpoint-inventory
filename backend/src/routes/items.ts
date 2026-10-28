import { Router, type Request, type Response } from "express";
import { pool } from "../database/db.js";

const router = Router();

// returns the select query for the item get methods, based on the search parameter provided
// separate function so both / and /:id can use it
// expects searchCondition to be valid sql
function getItemQuery(searchCondition: string): string {
  return `
      SELECT
        i.item_id AS "id",
        i.name,
        i.barcode,
        i.price,
        i.serial_number AS "serialNumber",
        i.unit,

        (
            SELECT json_agg(n.nickname)
            FROM item_nickname n
            WHERE n.item_id = i.item_id
        ) AS nicknames,

        (
          SELECT json_agg(img.image_path)
          FROM item_image img
          WHERE img.item_id = i.item_id
        ) AS images,

        (
            SELECT json_agg(
                json_build_object(
                    'warehouseId', l.warehouse_id,
                    'shelfRow', l.shelf_row,
                    'shelfBay', l.shelf_bay,
                    'shelfLocation', l.shelf_location,
                    'quantity', l.quantity
                )
            )
            FROM item_location l
            WHERE l.item_id = i.item_id
        ) AS locations

      FROM item i
      ${searchCondition ? `WHERE ${searchCondition}` : ""}
      ORDER BY i.item_id;
    `;
}

router.get("/", async (req: Request, res: Response) => {
  // accepted params
  const searchParameters = [
    "searchByName",
    "searchByNickname",
    "searchByBarcode",
    "searchBySerialNumber",
    "search",
  ];

  // get the search parameters from the query string
  const providedParameters = searchParameters.filter(
    (parameter) => parameter in req.query,
  );

  // too many?
  if (providedParameters.length > 1) {
    return res.status(400).json({
      error:
        "More than one search parameter was provided, or the request contains other invalid search data.",
    });
  }

  let searchValue: string = "";
  let searchCondition: string = "";

  if (providedParameters.length === 1) {
    const parameter = providedParameters[0];
    searchValue = req.query[parameter] as string;

    // if invalid search term
    // i do not know why the query fails if it is empty, but it does, so we will just not allow it
    if (typeof searchValue !== "string" || !searchValue.trim()) {
      return res.status(400).json({
        error:
          "More than one search parameter was provided, or the request contains other invalid search data.",
      });
    }

    switch (parameter) {
      case "searchByName":
        searchCondition = `i.name ILIKE $1`;
        break;

      case "searchByNickname":
        searchCondition = `EXISTS (
          SELECT 1
          FROM item_nickname n
          WHERE n.item_id = i.item_id AND n.nickname ILIKE $1
        )`;
        break;

      case "searchByBarcode":
        searchCondition = `i.barcode ILIKE $1`;
        break;

      case "searchBySerialNumber":
        searchCondition = `i.serial_number ILIKE $1`;
        break;

      case "search":
        searchCondition = `i.name ILIKE $1 OR i.barcode ILIKE $1 OR i.serial_number ILIKE $1 OR EXISTS (
          SELECT 1
          FROM item_nickname n
          WHERE n.item_id = i.item_id AND n.nickname ILIKE $1
        )`;
        break;
    }
  }

  try {
    //create search value
    let values: string[];
    if (searchValue === "") {
      values = [];
    } else {
      values = [`%${searchValue}%`];
    }

    // run query
    const result = await pool.query(getItemQuery(searchCondition), values);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  const id = req.params.id;

  // validate id
  if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
    return res
      .status(400)
      .json({ error: "The ID is invalid. ID must be integer." });
  }

  try {
    const result = await pool.query(getItemQuery("i.item_id = $1"), [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Item not found." });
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
  const {
    name,
    barcode,
    price,
    serialNumber,
    unit,
    photographPath,
    nicknames = [],
    images = [],
    locations,
  } = req.body;
  // TODO: validate the data more closely, for now just check if the required data is there
  // also want to validate optional data if it exists so it doesnt just fail in the query

  // check mandatory
  if (
    typeof name !== "string" ||
    !name.trim() ||
    !Array.isArray(locations) ||
    locations.length === 0
  ) {
    return res
      .status(400)
      .json({ error: "Request data is invalid or required data is missing." });
  }

  // check location more closely
  for (const location of locations) {
    if (
      typeof location.warehouseId !== "number" ||
      typeof location.shelfRow !== "string" ||
      typeof location.shelfBay !== "string" ||
      typeof location.shelfLocation !== "string"
    ) {
      return res.status(400).json({
        error: "Request data is invalid or required data is missing.",
      });
    }
  }

  const client = await pool.connect();

  // add the information to the database
  try {
    await client.query("BEGIN");

    //create the actual item
    // returns item id to use in storing nikcnames and locations
    const insertItemQuery = `
      INSERT INTO item (name, barcode, price, serial_number, unit, photograph_path)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING item_id;
    `;
    const insertItemValues = [
      name,
      barcode ?? null,
      price ?? null,
      serialNumber ?? null,
      unit ?? null,
      photographPath ?? null,
    ];
    const itemResult = await client.query(insertItemQuery, insertItemValues);
    const itemId = itemResult.rows[0].item_id;

    // insert nicknames if any
    for (const nickname of nicknames) {
      await client.query(
        `INSERT INTO item_nickname (item_id, nickname)
                 VALUES ($1, $2)`,
        [itemId, nickname],
      );
    }

    // insert images if any
    for (const image of images) {
      await client.query(
        `INSERT INTO item_image (item_id, image_path)
         VALUES ($1, $2)`,
        [itemId, image],
      );
    }

    // insert locations
    for (const location of locations) {
      await client.query(
        `INSERT INTO item_location (item_id, warehouse_id, shelf_row, shelf_bay, shelf_location, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          itemId,
          location.warehouseId,
          location.shelfRow,
          location.shelfBay,
          location.shelfLocation,
          location.quantity ?? null,
        ],
      );
    }

    // everything done
    await client.query("COMMIT");
    res.status(201).json({ message: "The item was succesfully created." });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error(error);
    // could give more specific in case submitted data is wrong, we do not validate optional data right now
    res.status(500).json({ error: "Internal server error" });
  } finally {
    client.release();
  }
});

router.patch('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  /*  TODO: no way to update locations, nicknames, or images

      How should this be done? Doc is unclear

      Consider something patching location: The request includes a new location.
      Should the previous location be deleted and this new one added? If the old
      ones arent deleted, how do we deal with e.g. shelfs changing in a warehouse?
      Also no way to easily update quantity if that is the case.
  */

  // validate ID
  if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      error: 'The ID is invalid. ID must be integer.'
    });
  }

  // fields that can be updated
  // needs to be record because API uses camelCase and database uses snake_case
  const allowedFields: Record<string, string> = {
    name: 'name',
    barcode: 'barcode',
    price: 'price',
    serialNumber: 'serial_number',
    unit: 'unit'
  };

  const updates: string[] = [];
  const values: unknown[] = [];

  // build query
  for (const [field, value] of Object.entries(req.body)) {

    // reject unknown fields
    if (!(field in allowedFields)) {
      return res.status(400).json({
        error: 'Bad Request'
      });
    }

    // name cannot be null
    if (field === 'name' && value === null) {
      return res.status(400).json({
        error: 'Name cannot be null.'
      });
    }

    values.push(value);

    updates.push(
      `${allowedFields[field]} = $${values.length}`
    );
  }

  try {
    // nothing to update
    if (updates.length === 0) {
      const result = await pool.query(
        'SELECT item_id FROM item WHERE item_id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: 'No item exists with the specified ID.'
        });
      }

      return res.status(200).json({
        message: 'The item was successfully updated.'
      });
    }

    // id is last parameter
    values.push(id);

    const query = `
      UPDATE item
      SET ${updates.join(', ')}
      WHERE item_id = $${values.length}
      RETURNING item_id;
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'No item exists with the specified ID.'
      });
    }

    return res.status(200).json({
      message: 'The item was successfully updated.'
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'Internal server error'
    });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = req.params.id;

  // do the deletion
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // check if item exists
    const itemResult = await client.query(
      "SELECT item_id FROM item WHERE item_id = $1",
      [id],
    );

    if (itemResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        error: "No item exists with the specified ID.",
      });
    }

    // delete locations
    await client.query("DELETE FROM item_location WHERE item_id = $1", [id]);

    // delete nicknames
    await client.query("DELETE FROM item_nickname WHERE item_id = $1", [id]);

    // delete images
    await client.query("DELETE FROM item_image WHERE item_id = $1", [id]);

    // delete item
    await client.query("DELETE FROM item WHERE item_id = $1", [id]);

    // done and ok
    await client.query("COMMIT");
    return res
      .status(204)
      .json({ message: "The item was successfully deleted." });
  } catch (error) {
    // somethign went wrong with query
    await client.query("ROLLBACK");

    console.error(error);

    return res.status(500).json({
      error: "Internal server error",
    });
  } finally {
    client.release();
  }
});

export default router;
