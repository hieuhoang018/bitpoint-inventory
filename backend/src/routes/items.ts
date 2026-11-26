import { Router, type Request, type Response } from "express";
import multer from "multer";
import {
  saveImage,
  deleteImage,
  cleanupImageDirectory,
  renameImage,
} from "../services/imageService.js";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { parsePagination, isValidId } from "../common/common.js";
import { log } from "node:console";

const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8",
  limits: {
    files: 10,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error(
          "Unsupported image type. Only JPG, PNG and WEBP are allowed.",
        ),
      );
    }

    callback(null, true);
  },
});

const allowedImageExtensions = [".jpg", ".jpeg", ".png", ".webp"];

// returns an error message if any uploaded image has an invalid name or extension, otherwise null
function validateImageFiles(images: Express.Multer.File[]): string | null {
  log("Validating image files");
  const imageNames = images.map((image) => image.originalname);

  const nameError = validateImageNames(imageNames);

  if (nameError) {
    return nameError;
  }

  for (const image of images) {
    const extension = path.extname(image.originalname).toLowerCase();

    if (!allowedImageExtensions.includes(extension)) {
      return "Invalid image type. Allowed types: JPG, JPEG, PNG, WebP.";
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(image.mimetype)) {
      return "Unsupported image type. Only JPG, PNG and WEBP are allowed.";
    }
  }

  return null;
}

function validateImageNames(imageNames: unknown): string | null {
  log("Validating image names");
  if (!Array.isArray(imageNames)) {
    return "Image filenames must be an array.";
  }

  if (
    !imageNames.every(
      (filename) =>
        typeof filename === "string" &&
        filename.length > 0 &&
        filename.length <= 255 &&
        path.basename(filename) === filename &&
        !filename.includes("\\"),
    )
  ) {
    return "Invalid image filename.";
  }

  if (new Set(imageNames).size !== imageNames.length) {
    return "Duplicate image filenames are not allowed.";
  }

  return null;
}

// does item with itemId exist in the database. lock to lock the row for update if true, false if not found
// want to lock for patch at least
async function itemExists(
  client: PoolClient,
  itemId: string,
  lock = false,
): Promise<boolean> {
  log("Checking if item exists in database.");
  const result = await client.query(
    `SELECT item_id
     FROM item
     WHERE item_id = $1
     ${lock ? "FOR UPDATE" : ""}`,
    [itemId],
  );

  return result.rows.length > 0;
}

// validation for nicknames
function validateNicknames(nicknames: unknown): string | null {
  log("Validating nicknames");
  if (!Array.isArray(nicknames)) {
    return "Nicknames must be an array.";
  }

  if (!nicknames.every((nickname) => typeof nickname === "string")) {
    return "Every nickname must be a string.";
  }

  return null;
}

// tests whether manufacturer id and device type id are valid
// returns error message if invalid, otherwise null
async function validateItemReferences(
  pool: Pool,
  manufacturerId: unknown,
  deviceTypeId: unknown,
): Promise<string | null> {
  log("Validating manufacturer and device type");
  if (manufacturerId != null) {
    const result = await pool.query(
      "SELECT manufacturer_id FROM manufacturer WHERE manufacturer_id = $1",
      [manufacturerId],
    );

    if (result.rows.length === 0) {
      return "The specified manufacturer does not exist.";
    }
  }

  if (deviceTypeId != null) {
    const result = await pool.query(
      "SELECT device_type_id FROM device_type WHERE device_type_id = $1",
      [deviceTypeId],
    );

    if (result.rows.length === 0) {
      return "The specified device type does not exist.";
    }
  }

  return null;
}

// parses json fields from the request body, returning the parsed values or an error if parsing fails
// used with forms that send json as strings, at least POST and PATCH for now
function parseJsonFields(
  body: Record<string, any>,
  fields: string[],
  defaults: Record<string, unknown> = {},
): { success: true; values: Record<string, any> } | { success: false } {
  const values: Record<string, any> = {};
  log("Parsing JSON from request body");
  try {
    for (const field of fields) {
      const value = body[field] === undefined ? defaults[field] : body[field];

      values[field] = typeof value === "string" ? JSON.parse(value) : value;
    }

    return { success: true, values };
  } catch {
    return { success: false };
  }
}

type ItemUpdates = {
  updates: string[];
  values: unknown[];
};

const allowedItemFields: Record<string, string> = {
  name: "name",
  barcode: "barcode",
  price: "price",
  serialNumber: "serial_number",
  unit: "unit",
  manufacturerId: "manufacturer_id",
  deviceTypeId: "device_type_id",
  description: "description",
};

// builds the SQL updates and values for item fields
function buildItemUpdates(
  body: Record<string, unknown>,
): { success: true; result: ItemUpdates } | { success: false; error: string } {
  const updates: string[] = [];
  const values: unknown[] = [];

  for (const [field, value] of Object.entries(body)) {
    // These fields are handled separately
    if (
      field === "nicknames" ||
      field === "locations" ||
      field === "removeImages"
    ) {
      continue;
    }

    // Reject unknown fields
    if (!(field in allowedItemFields)) {
      return {
        success: false,
        error: "Bad Request",
      };
    }

    // Name cannot be empty
    if (field === "name" && (typeof value !== "string" || !value.trim())) {
      return {
        success: false,
        error: "Name cannot be null or empty.",
      };
    }

    values.push(value);
    updates.push(`${allowedItemFields[field]} = $${values.length}`);
  }

  return {
    success: true,
    result: { updates, values },
  };
}

// validation for new locations
function validateNewLocations(locations: unknown): string | null {
  log("Validating locations");
  if (!Array.isArray(locations)) {
    return "Locations must be an array.";
  }

  for (const location of locations) {
    if (
      !location ||
      typeof location !== "object" ||
      Array.isArray(location) ||
      typeof location.warehouseId !== "number" ||
      typeof location.shelfRow !== "string" ||
      typeof location.shelfBay !== "string" ||
      typeof location.shelfLocation !== "string"
    ) {
      return "Location data is invalid. ID must be a number and shelf* fields must be strings.";
    }
  }

  return null;
}

// validation for existing locations
// does not check location id exists, that is a separate check
function validateLocationUpdates(locations: unknown): string | null {
  log("Validating location object(s)");
  if (!locations || typeof locations !== "object" || Array.isArray(locations)) {
    return "Locations must be an object.";
  }

  const allowedFields = [
    "warehouseId",
    "shelfRow",
    "shelfBay",
    "shelfLocation",
    "quantity",
  ];

  for (const [locationId, locationData] of Object.entries(locations)) {
    if (!isValidId(locationId) && locationId !== "new") {
      return "Invalid location ID.";
    }

    if (
      !locationData ||
      typeof locationData !== "object" ||
      Array.isArray(locationData)
    ) {
      return "Location data must be an object.";
    }

    for (const [field, value] of Object.entries(locationData)) {
      if (
        !allowedFields.includes(field) ||
        (value === null && field !== "quantity")
      ) {
        return "Invalid location field or value.";
      }
    }
  }

  return null;
}

// validate location exists
async function validateExistingLocations(
  client: PoolClient,
  itemId: string,
  locations: Record<string, unknown>,
): Promise<boolean> {
  log("Validating existing locations");
  const locationIds = Object.keys(locations).filter((id) => id !== "new");

  if (locationIds.length === 0) {
    return true;
  }

  const result = await client.query(
    `SELECT location_id
    FROM item_location
    WHERE item_id = $1
      AND location_id = ANY($2::bigint[])
    FOR UPDATE`,
    [itemId, locationIds],
  );

  return result.rows.length === locationIds.length;
}

// handle updating existing locations for patch route
async function updateItemLocations(
  client: PoolClient,
  itemId: string,
  locations: PatchLocations,
): Promise<string | null> {
  // Check that existing location IDs belong to this item
  const locationsValid = await validateExistingLocations(
    client,
    itemId,
    locations,
  );

  if (!locationsValid) {
    return "One or more locations do not exist for this item.";
  }

  for (const [locationId, data] of Object.entries(locations)) {
    // Insert new location
    if (locationId === "new") {
      const requiredFields = [
        "warehouseId",
        "shelfRow",
        "shelfBay",
        "shelfLocation",
      ];

      for (const field of requiredFields) {
        if (!(field in data)) {
          return "New location is missing required fields.";
        }
      }

      log("Updating item locations to database");
      await client.query(
        `INSERT INTO item_location (
          item_id,
          warehouse_id,
          shelf_row,
          shelf_bay,
          shelf_location,
          quantity
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          itemId,
          data.warehouseId,
          data.shelfRow,
          data.shelfBay,
          data.shelfLocation,
          data.quantity ?? null,
        ],
      );

      continue;
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    for (const [field, value] of Object.entries(data)) {
      values.push(value);
      updates.push(`${allowedLocationFields[field]} = $${values.length}`);
    }

    if (updates.length > 0) {
      values.push(locationId, itemId);

      await client.query(
        `UPDATE item_location
         SET ${updates.join(", ")}
         WHERE location_id = $${values.length - 1}
           AND item_id = $${values.length}`,
        values,
      );
    }
  }

  return null;
}

async function insertItemNicknames(
  client: PoolClient,
  itemId: string,
  nicknames: string[],
): Promise<void> {
  log("Inserting nicknames to database.");
  if (nicknames.length === 0) {
    return;
  }

  await client.query(
    `INSERT INTO item_nickname (item_id, nickname)
     SELECT $1, nickname
     FROM unnest($2::varchar[]) AS entries(nickname)`,
    [itemId, nicknames],
  );
}

async function deleteItemNicknames(
  client: PoolClient,
  itemId: string,
): Promise<void> {
  log("Deleting item nicknames");
  await client.query("DELETE FROM item_nickname WHERE item_id = $1", [itemId]);
}

async function replaceItemNicknames(
  client: PoolClient,
  itemId: string,
  nicknames: string[],
): Promise<void> {
  await deleteItemNicknames(client, itemId);
  await insertItemNicknames(client, itemId, nicknames);
}

// logic for updating item images, used in PATCH route
// now supports replacing images with the same name by writing to a temp file and renaming after COMMIT
async function updateItemImages(
  client: PoolClient,
  imagesFolderPath: string,
  itemId: string,
  files: Express.Multer.File[],
  removedImageNames: string[],
  savedImageNames: string[],
  replacedImages: ReplacedImage[],
): Promise<void> {
  log("Updating item images");
  for (const file of files) {
    const imageName = path.basename(file.originalname);

    const existingImage = await client.query(
      `SELECT image_path
       FROM item_image
       WHERE item_id = $1 AND image_path = $2`,
      [itemId, imageName],
    );

    if (existingImage.rows.length > 0) {
      throw new Error("An image with this filename already exists.");
    }

    const isReplacement = removedImageNames.includes(imageName);

    const fileName = isReplacement
      ? `.tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`
      : imageName;

    const saved = await saveImage(
      imagesFolderPath,
      itemId,
      fileName,
      file.buffer,
    );

    if (!saved) {
      throw new Error("Failed to save image.");
    }

    // Track files so the caller can clean them up if the transaction fails.
    savedImageNames.push(fileName);

    if (isReplacement) {
      replacedImages.push({
        tempName: fileName,
        imageName,
      });
    }

    await client.query(
      `INSERT INTO item_image (item_id, image_path)
       VALUES ($1, $2)`,
      [itemId, imageName],
    );
  }
}

// replace old images with new ones if they share the same name and delete old images that were removed
async function finalizeItemImages(
  imagesFolderPath: string,
  itemId: string,
  replacedImages: ReplacedImage[],
  removedImageNames: string[],
): Promise<void> {
  // move replacement images over the old files.
  for (const { tempName, imageName } of replacedImages) {
    await renameImage(imagesFolderPath, itemId, tempName, imageName);
  }

  // delete old files that weren't replaced.
  for (const imageName of removedImageNames) {
    if (replacedImages.some((image) => image.imageName === imageName)) {
      continue;
    }

    await deleteImage(imagesFolderPath, itemId, imageName);
  }

  await cleanupImageDirectory(imagesFolderPath, itemId);
}

async function deleteItemImages(
  client: PoolClient,
  itemId: string,
  imageNames: string[],
): Promise<string[]> {
  if (imageNames.length === 0) {
    return [];
  }
  const result = await client.query(
    `SELECT image_path
     FROM item_image
     WHERE item_id = $1
       AND image_path = ANY($2::varchar[])
     FOR UPDATE`,
    [itemId, imageNames],
  );

  if (result.rows.length !== imageNames.length) {
    throw new Error("One or more images do not exist for this item.");
  }

  const removedImageNames: string[] = result.rows.map((row) => row.image_path);
  log("Deleting item image names from database.");
  await client.query(
    `DELETE FROM item_image
     WHERE item_id = $1
       AND image_path = ANY($2::varchar[])`,
    [itemId, removedImageNames],
  );

  return removedImageNames;
}

// parses the search query parameters and returns the corresponding SQL condition and value for GET
function parseItemSearch(query: Request["query"]):
  | {
      valid: true;
      searchCondition: string;
      searchValue: string;
    }
  | {
      valid: false;
    } {
  const searchParameters = [
    "searchByName",
    "searchByNickname",
    "searchByBarcode",
    "searchBySerialNumber",
    "search",
  ] as const;
  
  log("Parsing search parameters");

  const providedParameters = searchParameters.filter(
    (parameter) => parameter in query,
  );

  if (providedParameters.length > 1) {
    return { valid: false };
  }

  if (providedParameters.length === 0) {
    return {
      valid: true,
      searchCondition: "",
      searchValue: "",
    };
  }

  const parameter = providedParameters[0];
  const searchValue = query[parameter];

  if (typeof searchValue !== "string" || !searchValue.trim()) {
    return { valid: false };
  }

  let searchCondition: string;

  switch (parameter) {
    case "searchByName":
      searchCondition = "i.name ILIKE $1";
      break;

    case "searchByNickname":
      searchCondition = `EXISTS (
        SELECT 1
        FROM item_nickname n
        WHERE n.item_id = i.item_id AND n.nickname ILIKE $1
      )`;
      break;

    case "searchByBarcode":
      searchCondition = "i.barcode ILIKE $1";
      break;

    case "searchBySerialNumber":
      searchCondition = "i.serial_number ILIKE $1";
      break;

    case "search":
      searchCondition = `i.name ILIKE $1
        OR i.barcode ILIKE $1
        OR i.serial_number ILIKE $1
        OR EXISTS (
          SELECT 1
          FROM item_nickname n
          WHERE n.item_id = i.item_id AND n.nickname ILIKE $1
        )`;
      break;
  }

  return {
    valid: true,
    searchCondition,
    searchValue,
  };
}

type PatchLocations = Record<string, Record<string, unknown>>;

type ReplacedImage = {
  tempName: string;
  imageName: string;
};

const allowedLocationFields: Record<string, string> = {
  warehouseId: "warehouse_id",
  shelfRow: "shelf_row",
  shelfBay: "shelf_bay",
  shelfLocation: "shelf_location",
  quantity: "quantity",
};

// returns the select query for the item get methods, based on the search parameter provided
// separate function so both / and /:id can use it
// expects searchCondition and paginationClause to be valid sql
function getItemQuery(searchCondition: string, paginationClause = ""): string {
  log("Executing item GET query");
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

        (
           SELECT json_agg(
              json_build_object(
                  'id', l.location_id,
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
      ORDER BY i.item_id
      ${paginationClause};
    `;
}

export default function CreateItemsRouter(
  pool: Pool,
  imagesFolderPath: string,
) {
  const router = Router();

  router.get("/", async (req: Request, res: Response) => {
    // optional pagination (?page=&limit=), full list if neither is given
    const paginationResult = parsePagination(req.query);
    if (!paginationResult.ok) {
      return res.status(400).json({ error: paginationResult.error });
    }
    const { pagination } = paginationResult;
    
    const search = parseItemSearch(req.query);

    if (!search.valid) {
      return res.status(400).json({
        error:
          "More than one search parameter was provided, or the request contains other invalid search data.",
      });
    }

    const { searchCondition, searchValue } = search;

    try {
      //create search value
      let values: (string | number)[];
      if (searchValue === "") {
        values = [];
      } else {
        values = [`%${searchValue}%`];
      }

      if (!pagination) {
        // run query
        const result = await pool.query(getItemQuery(searchCondition), values);
        return res.json(result.rows);
      }

      // paginated: fetch one page and the total number of matching items
      const paginationClause = `LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      const [result, countResult] = await Promise.all([
        pool.query(getItemQuery(searchCondition, paginationClause), [
          ...values,
          pagination.limit,
          pagination.offset,
        ]),
        pool.query(
          `SELECT COUNT(*)::int AS total FROM item i
           ${searchCondition ? `WHERE ${searchCondition}` : ""}`,
          values,
        ),
      ]);

      res.set("X-Total-Count", String(countResult.rows[0].total));

      res.json(result.rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/:id", async (req: Request, res: Response) => {
    // force id to be a simple string so ts is not mad
    const id = req.params.id as string;

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "The ID is invalid. ID must be integer.",
      });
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

  router.post(
    "/",
    upload.array("images", 10),
    async (req: Request, res: Response) => {
      const {
        name,
        barcode,
        price,
        serialNumber,
        unit,
        manufacturerId,
        deviceTypeId,
        description,
      } = req.body;

      const copies = Number(req.body.copies ?? 1);

      if (!Number.isInteger(copies) || copies < 1 || copies > 100) {
        return res.status(400).json({
          error: "Copies must be an integer between 1 and 100.",
        });
      }

      const parsedFields = parseJsonFields(
        req.body,
        ["locations", "nicknames"],
        {
          locations: [],
          nicknames: [],
        },
      );

      if (!parsedFields.success) {
        return res.status(400).json({
          error: "Locations and nicknames must contain valid JSON.",
        });
      }

      const { locations, nicknames } = parsedFields.values;

      const images = (req.files as Express.Multer.File[]) ?? [];

      if (copies > 1 && images.length > 0) {
        return res.status(400).json({
          error: "Image uploads are not allowed when creating multiple copies.",
        });
      }

      // check mandatory
      if (typeof name !== "string" || !name.trim()) {
        return res
          .status(400)
          .json({ error: "Name data is invalid or missing." });
      }

      const locationError = validateNewLocations(locations);

      if (locationError) {
        return res.status(400).json({ error: locationError });
      }

      // each copy is one unit, so a location quantity above 1 would multiply stock by the number of copies
      if (
        copies > 1 &&
        (locations ?? []).some(
          (location: { quantity?: unknown }) =>
            location.quantity != null && location.quantity !== 1,
        )
      ) {
        return res.status(400).json({
          error:
            "Location quantity must be 1 or omitted when creating multiple copies.",
        });
      }

      // Serial number requires manufacturer and device type and multiple copies cannot have serial numbers
      const normalizedSerialNumber = serialNumber === "" ? null : serialNumber;

      if (copies > 1 && normalizedSerialNumber != null) {
        return res.status(400).json({
          error:
            "Serial numbers cannot be provided when creating multiple copies.",
        });
      }

      if (
        normalizedSerialNumber != null &&
        (manufacturerId == null || deviceTypeId == null)
      ) {
        return res.status(400).json({
          error:
            "Manufacturer and device type are required when a serial number is provided.",
        });
      }

      if (normalizedSerialNumber != null && (locations ?? []).length > 1) {
        return res.status(400).json({
          error:
            "If serial number is provided an item can only have one location.",
        });
      }

      // check if manufactuturer and device type exist if provided
      const nicknameError = validateNicknames(nicknames);

      if (nicknameError) {
        return res.status(400).json({ error: nicknameError });
      }

      const referenceError = await validateItemReferences(
        pool,
        manufacturerId,
        deviceTypeId,
      );

      if (referenceError) {
        return res.status(400).json({ error: referenceError });
      }

      //validate images
      const imageError = validateImageFiles(images);

      if (imageError) {
        return res.status(400).json({ error: imageError });
      }

      const client = await pool.connect();

      const createdItemIds: string[] = [];
      const savedImages: { itemId: string; imageName: string }[] = [];

      try {
        log("Inserting item(s) to database.");
        await client.query("BEGIN");

        for (let i = 0; i < copies; i++) {
          const insertItemQuery = `
            INSERT INTO item (
              name,
              barcode,
              price,
              serial_number,
              unit,
              manufacturer_id,
              device_type_id,
              description
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING item_id;
          `;

          const insertItemValues = [
            name,
            barcode ?? null,
            price ?? null,
            normalizedSerialNumber,
            unit ?? null,
            manufacturerId ?? null,
            deviceTypeId ?? null,
            description ?? null,
          ];

          const itemResult = await client.query(
            insertItemQuery,
            insertItemValues,
          );

          const itemId = itemResult.rows[0].item_id.toString();
          createdItemIds.push(itemId);

          // nicknames
          await insertItemNicknames(client, itemId, nicknames);

          log("Inserting item location(s) to database.");
          // locations
          for (const location of locations ?? []) {
            await client.query(
              `INSERT INTO item_location (
                item_id,
                warehouse_id,
                shelf_row,
                shelf_bay,
                shelf_location,
                quantity
              )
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

          // images
          for (const image of images) {
            const imageName = path.basename(image.originalname);

            const saved = await saveImage(
              imagesFolderPath,
              itemId,
              imageName,
              image.buffer,
            );

            if (!saved) {
              throw new Error("Failed to save image.");
            }

            savedImages.push({ itemId, imageName });

            log("Inserting image path(s) to database.");
            await client.query(
              `INSERT INTO item_image (item_id, image_path)
              VALUES ($1, $2)`,
              [itemId, imageName],
            );
          }
        }

        await client.query("COMMIT");

        return res.status(201).json({
          message: `Successfully created ${copies} item(s).`,
          itemIds: createdItemIds,
        });
      } catch (error) {
        await client.query("ROLLBACK");

        // delete files posted if the transaction failed
        for (const image of savedImages) {
          await deleteImage(imagesFolderPath, image.itemId, image.imageName);
        }

        for (const itemId of createdItemIds) {
          await cleanupImageDirectory(imagesFolderPath, itemId);
        }

        console.error(error);

        return res.status(500).json({
          error: "Internal server error",
        });
      } finally {
        client.release();
      }
    },
  );

  router.patch(
    "/:id",
    upload.array("images", 10),
    async (req: Request, res: Response) => {
      // force id to be a simple string so ts is not mad
      const id = req.params.id as string;

      if (!isValidId(id)) {
        return res.status(400).json({
          error: "The ID is invalid. ID must be integer.",
        });
      }

      const files = (req.files as Express.Multer.File[]) ?? [];

      const parsedFields = parseJsonFields(
        req.body,
        ["nicknames", "locations", "removeImages"],
        {
          removeImages: [],
        },
      );

      if (!parsedFields.success) {
        return res.status(400).json({
          error: "Invalid JSON in nicknames, locations, or removeImages.",
        });
      }

      const { nicknames, locations } = parsedFields.values;
      const removeImages = parsedFields.values.removeImages as string[];

      const imageError = validateImageFiles(files);

      if (imageError) {
        return res.status(400).json({ error: imageError });
      }

      const removeImagesError = validateImageNames(removeImages);

      if (removeImagesError) {
        return res.status(400).json({
          error: removeImagesError,
        });
      }

      const updateLocations = locations !== undefined;

      if (updateLocations) {
        const locationError = validateLocationUpdates(locations);

        if (locationError) {
          return res.status(400).json({ error: locationError });
        }
      }

      if (nicknames !== undefined) {
        const nicknameError = validateNicknames(nicknames);

        if (nicknameError) {
          return res.status(400).json({ error: nicknameError });
        }
      }

      const referenceError = await validateItemReferences(
        pool,
        req.body.manufacturerId,
        req.body.deviceTypeId,
      );

      if (referenceError) {
        return res.status(400).json({ error: referenceError });
      }

      const updateResult = buildItemUpdates(req.body);

      if (!updateResult.success) {
        return res.status(400).json({
          error: updateResult.error,
        });
      }

      const { updates, values } = updateResult.result;

      const savedImageNames: string[] = [];
      // images replaced under the same name are written to a temp file and renamed after COMMIT,
      // so a failed transaction never overwrites or deletes the original file
      const replacedImages: { tempName: string; imageName: string }[] = [];
      let removedImageNames: string[] = [];
      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        const exists = await itemExists(client, id, true);

        if (!exists) {
          await client.query("ROLLBACK");

          return res.status(404).json({
            error: "No item exists with the specified ID.",
          });
        }

        // remove selected images from db (not from filesystem yet, first do all db stuff)
        removedImageNames = await deleteItemImages(client, id, removeImages);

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
        if (nicknames !== undefined) {
          await replaceItemNicknames(client, id, nicknames);
        }

        // update locations
        if (updateLocations) {
          const locationError = await updateItemLocations(
            client,
            id,
            locations as PatchLocations,
          );

          if (locationError) {
            await client.query("ROLLBACK");

            return res.status(400).json({
              error: locationError,
            });
          }
        }

        // upload new images and add to db
        await updateItemImages(
          client,
          imagesFolderPath,
          id,
          files,
          removedImageNames,
          savedImageNames,
          replacedImages,
        );

        await client.query("COMMIT");

        try {
          await finalizeItemImages(
            imagesFolderPath,
            id,
            replacedImages,
            removedImageNames,
          );
        } catch (error) {
          console.error("Database updated, but image cleanup failed:", error);
        }

        return res.status(200).json({
          message: "The item was successfully updated.",
        });
      } catch (error) {
        await client.query("ROLLBACK");

        // delete newly uploaded files if the transaction failed
        for (const imageName of savedImageNames) {
          await deleteImage(imagesFolderPath, id, imageName);
        }

        await cleanupImageDirectory(imagesFolderPath, id);
        console.error(error);

        if (
          error instanceof Error &&
          error.message === "An image with this filename already exists."
        ) {
          return res.status(409).json({
            error: error.message,
          });
        }

        if (
          error instanceof Error &&
          error.message === "One or more images do not exist for this item."
        ) {
          return res.status(400).json({ error: error.message });
        }

        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "23505"
        ) {
          return res.status(409).json({
            error: "An image with this filename already exists.",
          });
        }

        return res.status(500).json({
          error: "Internal server error",
        });
      } finally {
        client.release();
      }
    },
  );

  router.delete("/:id", async (req: Request, res: Response) => {
    // force id to be a simple string so ts is not mad
    const id = req.params.id as string;

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "The ID is invalid. ID must be integer.",
      });
    }

    // do the deletion
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const exists = await itemExists(client, id, true);

      if (!exists) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          error: "No item exists with the specified ID.",
        });
      }

      // save image names to delete from filesystem after db deletion
      const imageResult = await client.query(
        "SELECT image_path FROM item_image WHERE item_id = $1",
        [id],
      );

      const imageNames: string[] = imageResult.rows.map(
        (row) => row.image_path,
      );

      // delete locations
      await client.query("DELETE FROM item_location WHERE item_id = $1", [id]);

      // delete nicknames
      await deleteItemNicknames(client, id);

      // delete images
      await client.query("DELETE FROM item_image WHERE item_id = $1", [id]);

      // delete item
      await client.query("DELETE FROM item WHERE item_id = $1", [id]);

      // done and ok
      await client.query("COMMIT");

      // delete image files
      for (const imageName of imageNames) {
        const deleted = await deleteImage(imagesFolderPath, id, imageName);

        if (!deleted) {
          console.error(`Failed to delete image: ${imageName}`);
        }
      }

      await cleanupImageDirectory(imagesFolderPath, id);

      // no content should not have response body
      return res.sendStatus(204);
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

  return router;
}
