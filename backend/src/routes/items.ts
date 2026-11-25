import { Router, type Request, type Response } from "express";
import multer from "multer";
import {
  saveImage,
  deleteImage,
  cleanupImageDirectory,
  renameImage,
} from "../services/imageService.js";
import path from "node:path";
import { Pool } from "pg";
import { parsePagination } from "../common/common.js";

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
  for (const image of images) {
    if (!image.originalname || image.originalname.length > 255) {
      return "Image file must have a valid filename.";
    }

    const extension = path.extname(image.originalname).toLowerCase();

    if (!allowedImageExtensions.includes(extension)) {
      return "Invalid image type. Allowed types: JPG, JPEG, PNG, WebP.";
    }
  }

  const imageNames = images.map((image) => path.basename(image.originalname));

  if (new Set(imageNames).size !== imageNames.length) {
    return "Duplicate image filenames are not allowed.";
  }

  return null;
}

// returns the select query for the item get methods, based on the search parameter provided
// separate function so both / and /:id can use it
// expects searchCondition and paginationClause to be valid sql
function getItemQuery(searchCondition: string, paginationClause = ""): string {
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

      let locations;
      let nicknames;

      try {
        // multipart sends JSON strings, JSON bodies send arrays as they are
        locations =
          typeof req.body.locations === "string"
            ? JSON.parse(req.body.locations)
            : (req.body.locations ?? []);
        nicknames =
          typeof req.body.nicknames === "string"
            ? JSON.parse(req.body.nicknames)
            : (req.body.nicknames ?? []);
      } catch {
        return res.status(400).json({
          error: "Locations and nicknames must contain valid JSON.",
        });
      }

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

      // Check locations only if provided
      if (locations !== undefined) {
        if (!Array.isArray(locations)) {
          return res.status(400).json({
            error: "Locations must be an array.",
          });
        }

        for (const location of locations) {
          if (
            typeof location.warehouseId !== "number" ||
            typeof location.shelfRow !== "string" ||
            typeof location.shelfBay !== "string" ||
            typeof location.shelfLocation !== "string"
          ) {
            return res.status(400).json({
              error:
                "Location data is invalid. ID must be a number and shelf* fields must be strings.",
            });
          }
        }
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

      if (!Array.isArray(nicknames) || !Array.isArray(images)) {
        return res.status(400).json({
          error: "Nicknames and image paths must be arrays.",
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

      //validate images
      const imageError = validateImageFiles(images);

      if (imageError) {
        return res.status(400).json({ error: imageError });
      }

      const client = await pool.connect();

      const createdItemIds: string[] = [];
      const savedImages: { itemId: string; imageName: string }[] = [];

      try {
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
          for (const nickname of nicknames) {
            await client.query(
              `INSERT INTO item_nickname (item_id, nickname)
              VALUES ($1, $2)`,
              [itemId, nickname],
            );
          }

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
      const { id } = req.params;

      // validate ID
      if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
          error: "The ID is invalid. ID must be integer.",
        });
      }

      const files = (req.files as Express.Multer.File[]) ?? [];

      let nicknames = req.body.nicknames;
      let locations = req.body.locations;
      let removeImages: string[] = [];

      try {
        if (typeof nicknames === "string") {
          nicknames = JSON.parse(nicknames);
        }

        if (typeof locations === "string") {
          locations = JSON.parse(locations);
        }

        if (typeof req.body.removeImages === "string") {
          removeImages = JSON.parse(req.body.removeImages);
        } else if (req.body.removeImages !== undefined) {
          removeImages = req.body.removeImages;
        }
      } catch {
        return res.status(400).json({
          error: "Invalid JSON in nicknames, locations, or removeImages.",
        });
      }

      const imageError = validateImageFiles(files);

      if (imageError) {
        return res.status(400).json({ error: imageError });
      }

      if (nicknames !== undefined && !Array.isArray(nicknames)) {
        return res.status(400).json({
          error: "Nicknames must be an array.",
        });
      }

      if (
        locations !== undefined &&
        (!locations ||
          typeof locations !== "object" ||
          Array.isArray(locations))
      ) {
        return res.status(400).json({
          error: "Locations must be an object.",
        });
      }

      if (
        !Array.isArray(removeImages) ||
        !removeImages.every(
          (filename) =>
            typeof filename === "string" &&
            filename.length > 0 &&
            path.basename(filename) === filename &&
            !filename.includes("\\"),
        )
      ) {
        return res.status(400).json({
          error: "removeImages must be an array of filenames.",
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

      // location fields that can be updated
      const allowedLocationFields: Record<string, string> = {
        warehouseId: "warehouse_id",
        shelfRow: "shelf_row",
        shelfBay: "shelf_bay",
        shelfLocation: "shelf_location",
        quantity: "quantity",
      };

      // check whether to update locations
      const updateLocations = locations !== undefined;

      // validate locations
      if (updateLocations) {
        for (const [locationId, locationData] of Object.entries(locations)) {
          // validate location ID
          if (!/^[1-9]\d*$/.test(locationId) && locationId !== "new") {
            return res.status(400).json({ error: "Bad Request" });
          }

          for (const [field, value] of Object.entries(locationData as object)) {
            // reject unknown location fields and no values can be null except quantity
            if (
              !(field in allowedLocationFields) ||
              (value === null && field !== "quantity")
            ) {
              return res.status(400).json({ error: "Bad Request" });
            }
          }
        }
      }

      const updates: string[] = [];
      const values: unknown[] = [];

      // build query
      for (const [field, value] of Object.entries(req.body)) {
        // nicknames, locations and images are handled separately
        if (
          field === "nicknames" ||
          field === "locations" ||
          field === "removeImages"
        ) {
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

      const savedImageNames: string[] = [];
      // images replaced under the same name are written to a temp file and renamed after COMMIT,
      // so a failed transaction never overwrites or deletes the original file
      const replacedImages: { tempName: string; imageName: string }[] = [];
      let removedImageNames: string[] = [];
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

        // remove selected images from db (not from filesystem yet, first do all db stuff)
        if (removeImages.length > 0) {
          const existingImages = await client.query(
            `SELECT image_path
        FROM item_image
        WHERE item_id = $1
          AND image_path = ANY($2::varchar[])
        FOR UPDATE`,
            [id, removeImages],
          );

          if (existingImages.rows.length !== removeImages.length) {
            await client.query("ROLLBACK");

            return res.status(400).json({
              error: "One or more images do not exist for this item.",
            });
          }

          removedImageNames = existingImages.rows.map((row) => row.image_path);

          await client.query(
            `DELETE FROM item_image
        WHERE item_id = $1
          AND image_path = ANY($2::varchar[])`,
            [id, removedImageNames],
          );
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
        if (nicknames !== undefined) {
          if (!Array.isArray(nicknames)) {
            await client.query("ROLLBACK");
            return res.status(400).json({
              error: "Bad request",
            });
          }

          // delete all existing nicknames
          await client.query("DELETE FROM item_nickname WHERE item_id = $1", [
            id,
          ]);

          // insert new nicknames
          for (const nickname of nicknames) {
            await client.query(
              `INSERT INTO item_nickname (item_id, nickname)
            VALUES ($1, $2)`,
              [id, nickname],
            );
          }
        }

        // update locations
        if (updateLocations) {
          for (const [locationId, locationData] of Object.entries(locations)) {
            const data = locationData as Record<string, unknown>;

            // catch new locations
            if (locationId === "new") {
              // validate that all required fields are present
              const requiredFields = [
                "warehouseId",
                "shelfRow",
                "shelfBay",
                "shelfLocation",
              ];
              for (const field of requiredFields) {
                if (!(field in data)) {
                  await client.query("ROLLBACK");
                  return res.status(400).json({
                    error: `Bad request`,
                  });
                }
              }

              // insert new location
              const insertQuery = `
            INSERT INTO item_location (item_id, warehouse_id, shelf_row, shelf_bay, shelf_location, quantity)
            VALUES ($1, $2, $3, $4, $5, $6)
          `;
              await client.query(insertQuery, [
                id,
                data.warehouseId,
                data.shelfRow,
                data.shelfBay,
                data.shelfLocation,
                data.quantity,
              ]);

              // don't add to updates or values since new
              continue;
            }

            const locationUpdates: string[] = [];
            const locationValues: unknown[] = [];

            // build update for this location
            for (const [field, value] of Object.entries(data)) {
              locationValues.push(value);

              locationUpdates.push(
                `${allowedLocationFields[field]} = $${locationValues.length}`,
              );
            }

            // check that location belongs to this item
            const existingLocation = await client.query(
              `SELECT location_id
           FROM item_location
           WHERE location_id = $1 AND item_id = $2`,
              [locationId, id],
            );

            if (existingLocation.rows.length === 0) {
              await client.query("ROLLBACK");

              return res.status(404).json({
                error: `Location does not exist for this item.`,
              });
            }

            // update only if fields were provided
            if (locationUpdates.length > 0) {
              locationValues.push(locationId);
              locationValues.push(id);

              const locationQuery = `
            UPDATE item_location
            SET ${locationUpdates.join(", ")}
            WHERE location_id = $${locationValues.length - 1}
              AND item_id = $${locationValues.length};
          `;

              await client.query(locationQuery, locationValues);
            }
          }
        }

        // upload new images
        for (const file of files) {
          const imageName = path.basename(file.originalname);

          if (!imageName || imageName.length > 255) {
            await client.query("ROLLBACK");
            return res.status(400).json({
              error: "Image file must have a valid filename.",
            });
          }

          const existingImage = await client.query(
            `SELECT image_path
        FROM item_image
        WHERE item_id = $1 AND image_path = $2`,
            [id, imageName],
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
            id,
            fileName,
            file.buffer,
          );

          if (!saved) {
            throw new Error("Failed to save image.");
          }

          // savedImageNames holds the files on disk to delete if the transaction fails
          savedImageNames.push(fileName);

          if (isReplacement) {
            replacedImages.push({ tempName: fileName, imageName });
          }

          await client.query(
            `INSERT INTO item_image (item_id, image_path)
        VALUES ($1, $2)`,
            [id, imageName],
          );
        }

        await client.query("COMMIT");

        // move replacement images over the old files after successful commit
        for (const { tempName, imageName } of replacedImages) {
          await renameImage(imagesFolderPath, id, tempName, imageName);
        }

        // delete old physical image files after successful commit
        for (const imageName of removedImageNames) {
          // replaced images were already overwritten by the rename above
          if (replacedImages.some((image) => image.imageName === imageName)) {
            continue;
          }
          await deleteImage(imagesFolderPath, id, imageName);
        }

        await cleanupImageDirectory(imagesFolderPath, id);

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
      await client.query("DELETE FROM item_nickname WHERE item_id = $1", [id]);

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

  return router;
}
