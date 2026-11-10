import { Router, type Request, type Response } from "express";
import type { PoolClient } from "pg";
import { pool } from "../database/db.js";

const router = Router();

type ItemLocation = { locationId: number; quantity: number | null };

// validates an item's location list: [{ locationId, quantity? }, ...]
// returns the parsed list, or an error message for a 400 response
// an empty list is allowed, items can exist before they are stored anywhere
function parseItemLocations(
  locations: unknown,
): { locations: ItemLocation[] } | { error: string } {
  if (!Array.isArray(locations)) {
    return { error: "Locations must be an array." };
  }

  const seen = new Set<number>();
  const parsed: ItemLocation[] = [];

  for (const [index, entry] of locations.entries()) {
    const { locationId, quantity } = (entry ?? {}) as Record<string, unknown>;

    if (
      typeof locationId !== "number" ||
      !Number.isSafeInteger(locationId) ||
      locationId < 1
    ) {
      return {
        error: `Location at index ${index} is invalid. locationId must be a positive integer.`,
      };
    }

    if (
      quantity !== undefined &&
      quantity !== null &&
      (typeof quantity !== "number" || !Number.isFinite(quantity))
    ) {
      return {
        error: `Location at index ${index} is invalid. quantity must be a number or null.`,
      };
    }

    if (seen.has(locationId)) {
      return { error: `Location at index ${index} is listed more than once.` };
    }
    seen.add(locationId);

    parsed.push({ locationId, quantity: quantity ?? null });
  }

  return { locations: parsed };
}

// returns the index of the first location that does not exist, or -1
async function findMissingLocation(locations: ItemLocation[]): Promise<number> {
  if (locations.length === 0) return -1;

  const result = await pool.query(
    "SELECT location_id FROM storage_location WHERE location_id = ANY($1::bigint[])",
    [locations.map((l) => l.locationId)],
  );
  const existing = new Set(result.rows.map((row) => Number(row.location_id)));

  return locations.findIndex((l) => !existing.has(l.locationId));
}

async function insertItemLocations(
  client: PoolClient,
  itemId: string | number,
  locations: ItemLocation[],
): Promise<void> {
  for (const location of locations) {
    await client.query(
      `INSERT INTO item_location (item_id, location_id, quantity)
       VALUES ($1, $2, $3)`,
      [itemId, location.locationId, location.quantity],
    );
  }
}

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
            SELECT m.name
            FROM manufacturer m
            WHERE m.manufacturer_id = i.manufacturer_id
        ) AS "manufacturer",

        (
            SELECT dt.name
            FROM device_type dt
            WHERE dt.device_type_id = i.device_type_id
        ) AS "deviceType",

        i.description,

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

        -- items may have no locations yet, so default to an empty array
        COALESCE(
          (
            SELECT json_agg(
                json_build_object(
                    'locationId', sl.location_id,
                    'warehouseId', sl.warehouse_id,
                    'shelfRow', sl.shelf_row,
                    'shelfBay', sl.shelf_bay,
                    'shelfLocation', sl.shelf_location,
                    'quantity', il.quantity
                )
                ORDER BY sl.location_id
              )
              FROM item_location il
              JOIN storage_location sl ON sl.location_id = il.location_id
              WHERE il.item_id = i.item_id
          ),
          '[]'::json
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
    manufacturerId,
    deviceTypeId,
    description,
    nicknames = [],
    images = [],
    locations,
  } = req.body;
  // TODO: validate the data more closely, for now just check if the required data is there
  // also want to validate optional data if it exists so it doesnt just fail in the query

  // check mandatory
  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Name data is invalid or missing." });
  }

  // locations are optional, an item can be created before it is stored anywhere
  const parsedLocations = parseItemLocations(locations ?? []);
  if ("error" in parsedLocations) {
    return res.status(400).json({ error: parsedLocations.error });
  }

  const missingLocation = await findMissingLocation(parsedLocations.locations);
  if (missingLocation !== -1) {
    return res.status(400).json({
      error: `Location at index ${missingLocation} does not exist.`,
    });
  }

  // Serial number requires manufacturer and device type
  if (
    serialNumber != null &&
    (typeof manufacturerId == null || typeof deviceTypeId == null)
  ) {
    return res.status(400).json({
      error:
        "Manufacturer and device type are required when a serial number is provided.",
    });
  }

  if (!Array.isArray(nicknames) || !Array.isArray(images)) {
    return res.status(400).json({
      error: "Nicknames and image paths must be arrays.",
    });
  }

  // manufacturer and device type must be numbers if provided
  if (
    (manufacturerId !== undefined && typeof manufacturerId !== "number") ||
    (deviceTypeId !== undefined && typeof deviceTypeId !== "number")
  ) {
    return res.status(400).json({
      error: "Invalid manufacturer or device type ID.",
    });
  }

  // check if manufactuturer and device type exist if provided
  if (manufacturerId !== undefined) {
    const manufacturerResult = await pool.query(
      "SELECT manufacturer_id FROM manufacturer WHERE manufacturer_id = $1",
      [manufacturerId],
    );

    if (manufacturerResult.rows.length === 0) {
      return res.status(400).json({
        error: "The specified manufacturer does not exist.",
      });
    }
  }

  if (deviceTypeId !== undefined) {
    const deviceTypeResult = await pool.query(
      "SELECT device_type_id FROM device_type WHERE device_type_id = $1",
      [deviceTypeId],
    );

    if (deviceTypeResult.rows.length === 0) {
      return res.status(400).json({
        error: "The specified device type does not exist.",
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
      INSERT INTO item (name, barcode, price, serial_number, unit, manufacturer_id, device_type_id, description)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING item_id;
    `;
    const insertItemValues = [
      name,
      barcode ?? null,
      price ?? null,
      serialNumber ?? null,
      unit ?? null,
      manufacturerId ?? null,
      deviceTypeId ?? null,
      description ?? null,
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

    // link the item to its locations
    await insertItemLocations(client, itemId, parsedLocations.locations);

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

router.patch("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;

  // validate ID
  if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      error: "The ID is invalid. ID must be integer.",
    });
  }

  // normal fields that can be updated
  // needs to be record because API uses camelCase and database uses snake_case
  const allowedFields: Record<string, string> = {
    name: "name",
    barcode: "barcode",
    price: "price",
    serialNumber: "serial_number",
    unit: "unit",
    manufacturerId: "manufacturer_id",
    deviceTypeId: "device_type_id",
    description: "description",
  };

  // if locations are provided, they replace the item's whole location list
  let newLocations: ItemLocation[] | undefined;

  if (req.body.locations !== undefined) {
    const parsedLocations = parseItemLocations(req.body.locations);
    if ("error" in parsedLocations) {
      return res.status(400).json({ error: parsedLocations.error });
    }

    const missingLocation = await findMissingLocation(
      parsedLocations.locations,
    );
    if (missingLocation !== -1) {
      return res.status(400).json({
        error: `Location at index ${missingLocation} does not exist.`,
      });
    }

    newLocations = parsedLocations.locations;
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  // build query
  for (const [field, value] of Object.entries(req.body)) {
    // nicknames and locations are handled separately
    if (field === "nicknames" || field === "locations") {
      continue;
    }

    // reject unknown fields
    if (!(field in allowedFields)) {
      return res.status(400).json({
        error: "Bad Request",
      });
    }

    // name cannot be empty
    if (field === "name" && (typeof value !== "string" || !value.trim())) {
      return res.status(400).json({
        error: "Name cannot be null or empty.",
      });
    }

    // check device type exists
    if (field === "deviceTypeId" && value !== null) {
      const deviceTypeResult = await pool.query(
        "SELECT device_type_id FROM device_type WHERE device_type_id = $1",
        [value],
      );

      if (deviceTypeResult.rows.length === 0) {
        return res.status(400).json({
          error: "The specified device type does not exist.",
        });
      }
    }

    // check manufacturer exists
    if (field === "manufacturerId" && value !== null) {
      const manufacturerResult = await pool.query(
        "SELECT manufacturer_id FROM manufacturer WHERE manufacturer_id = $1",
        [value],
      );

      if (manufacturerResult.rows.length === 0) {
        return res.status(400).json({
          error: "The specified manufacturer does not exist.",
        });
      }
    }

    values.push(value);

    updates.push(`${allowedFields[field]} = $${values.length}`);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // check whether item exists
    const existingItem = await client.query(
      "SELECT item_id FROM item WHERE item_id = $1 FOR UPDATE",
      [id],
    );

    if (existingItem.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        error: "No item exists with the specified ID.",
      });
    }

    // update normal item fields if any were provided
    if (updates.length > 0) {
      values.push(id);

      const query = `
        UPDATE item
        SET ${updates.join(", ")}
        WHERE item_id = $${values.length};
      `;

      await client.query(query, values);
    }

    // replace nicknames if the field was provided
    if (req.body.nicknames !== undefined) {
      if (!Array.isArray(req.body.nicknames)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          error: "Bad request",
        });
      }

      // delete all existing nicknames
      await client.query("DELETE FROM item_nickname WHERE item_id = $1", [id]);

      // insert new nicknames
      for (const nickname of req.body.nicknames) {
        await client.query(
          `INSERT INTO item_nickname (item_id, nickname)
            VALUES ($1, $2)`,
          [id, nickname],
        );
      }
    }

    // replace the item's locations if the field was provided
    if (newLocations !== undefined) {
      await client.query("DELETE FROM item_location WHERE item_id = $1", [id]);
      await insertItemLocations(client, id, newLocations);
    }

    await client.query("COMMIT");

    return res.status(200).json({
      message: "The item was successfully updated.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);

    return res.status(500).json({
      error: "Internal server error",
    });
  } finally {
    client.release();
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = req.params.id;

  // id needs to be positive integer
  if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      error: "The ID is invalid. ID must be integer.",
    });
  }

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
