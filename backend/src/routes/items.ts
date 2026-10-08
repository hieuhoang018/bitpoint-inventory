import { Router, type Request, type Response } from 'express';
import { pool } from '../database/db.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT
        i.item_id AS "id",
        i.name,
        i.barcode,
        i.price,
        i.serial_number AS "serialNumber",
        i.unit,
        i.photograph_path AS "photographPath",

        (
            SELECT json_agg(n.nickname)
            FROM item_nickname n
            WHERE n.item_id = i.item_id
        ) AS nicknames,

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

export default router;
