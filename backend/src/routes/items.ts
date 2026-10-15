import { Router, type Request, type Response } from 'express';
import { pool } from '../database/db.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    // just return everything for now
    const result = await pool.query(`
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
      ORDER BY i.item_id;
    `);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  const id = req.params.id;

  // validate id
  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({error: ' The ID is invalid. ID must be integer.'});
  }

  // should maybe reuse the query from the get all items route, but for now just copy it here and add a where clause
  try {
    const result = await pool.query(
      `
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
        WHERE i.item_id = $1;
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({error: 'Item not found.'});
    }

    return res.status(200).json(result.rows[0]);

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const { name, barcode, price, serialNumber, unit, photographPath, nicknames = [], images = [], locations } = req.body;
  // TODO: validate the data more closely, for now just check if the required data is there
  // also want to validate optional data if it exists so it doesnt just fail in the query

  // check mandatory
  if (typeof(name) !== 'string' ||
      !name.trim() ||
      !Array.isArray(locations) ||
      locations.length === 0) {
        return res.status(400).json({ error: 'Request data is invalid or required data is missing.' });
  }

  // check location more closely
  for (const location of locations) {
    if (typeof(location.warehouseId) !== 'number' ||
        typeof(location.shelfRow) !== 'string' ||
        typeof(location.shelfBay) !== 'number' ||
        typeof(location.shelfLocation) !== 'number') {
          return res.status(400).json({ error: 'Request data is invalid or required data is missing.' });
    }
  }

  const client = await pool.connect();

  // add the information to the database
  try {
    await client.query('BEGIN');

    //create the actual item
    // returns item id to use in storing nikcnames and locations
    const insertItemQuery = `
      INSERT INTO item (name, barcode, price, serial_number, unit, photograph_path)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING item_id;
    `;
    const insertItemValues = [name, barcode ?? null, price ?? null, serialNumber ?? null, unit ?? null, photographPath ?? null];
    const itemResult = await client.query(insertItemQuery, insertItemValues);
    const itemId = itemResult.rows[0].item_id;

    // insert nicknames if any
    for (const nickname of nicknames) {
            await client.query(
                `INSERT INTO item_nickname (item_id, nickname)
                 VALUES ($1, $2)`,
                [itemId, nickname]
            );
    }

    // insert images if any
    for (const image of images) {
      await client.query(
        `INSERT INTO item_image (item_id, image_path)
         VALUES ($1, $2)`,
        [itemId, image]
      );
    }

    // insert locations
    for (const location of locations) {
      await client.query(
        `INSERT INTO item_location (item_id, warehouse_id, shelf_row, shelf_bay, shelf_location, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [itemId, location.warehouseId, location.shelfRow, location.shelfBay, location.shelfLocation, location.quantity ?? null]
      );
    }

    // everything done
    await client.query('COMMIT');
    res.status(201).json({ message: 'The item was succesfully created.'});

  } catch (error) {
    await client.query('ROLLBACK');

    console.error(error);
    // could give more specific in case submitted data is wrong, we do not validate optional data right now
    res.status(500).json({ error: 'Internal server error' });
  } 

  finally {
    client.release();
  }

});

router.delete('/:id', async (req: Request, res: Response) => {
  const id = req.params.id;

  // do the deletion
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // check if item exists
    const itemResult = await client.query(
      'SELECT item_id FROM item WHERE item_id = $1',
      [id]
    );

    if (itemResult.rowCount === 0) {
      await client.query('ROLLBACK');

      return res.status(404).json({
        error: 'No item exists with the specified ID.'
      });
    }

    // delete locations
    await client.query(
      'DELETE FROM item_location WHERE item_id = $1',
      [id]
    );

    // delete nicknames
    await client.query(
      'DELETE FROM item_nickname WHERE item_id = $1',
      [id]
    );

    // delete images
    await client.query(
      'DELETE FROM item_image WHERE item_id = $1',
      [id]
    );

    // delete item
    await client.query(
      'DELETE FROM item WHERE item_id = $1',
      [id]
    );

    // done and ok
    await client.query('COMMIT');
    return res.status(204).json({message: 'The item was successfully deleted.'});

  } catch (error) {
    // somethign went wrong with query
    await client.query('ROLLBACK');

    console.error(error);

    return res.status(500).json({
      error: 'Internal server error'
    });
  } finally {
    client.release();
  }
});

export default router;
