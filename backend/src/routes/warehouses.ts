import { Router, type Request, type Response } from 'express';
import { pool } from '../database/db.js';

const router = Router();

// Gets all warehouses
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT warehouse_id, name, location FROM warehouse ORDER BY warehouse_id'
    );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

  // get warehouse info by id
  // TODO: currently doesnt return amount of items in warehouse, only returns warehouse info
router.get('/:id', async (req: Request, res: Response) => {
  const id = req.params.id;

  //Check that ID is non zero starting integer
  if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({ error: 'The ID is invalid. ID must be integer.' });
  }

  try {
    const result = await pool.query(
      'SELECT warehouse_id, name, location FROM warehouse WHERE warehouse_id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'No warehouse exists with this ID.' });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

  // update warehouse name/location by id. At least one of the two fields must be given. If a field is given, it must be a non-empty string.
router.patch('/:id', async (req: Request, res: Response) => {
  const id = req.params.id;

  if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({ error: 'The ID is invalid. ID must be integer.' });
  }

  const { name, location } = req.body ?? {};

  // at least one field must be given
  if (name === undefined && location === undefined) {
    return res.status(400).json({ error: 'Nothing to update.' });
  }

  // a field that is given must be a non-empty string (null is rejected too). Needs testing, not sure if it works as intended.
  // IF fails when name or loc is undefined, ie. not sent?
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return res.status(400).json({ error: 'Invalid name.' });
  }
  if (location !== undefined && (typeof location !== 'string' || !location.trim())) {
    return res.status(400).json({ error: 'Invalid location.' });
  }

  try {
    const result = await pool.query(
      `UPDATE warehouse
       SET name = COALESCE($1, name),
           location = COALESCE($2, location)
       WHERE warehouse_id = $3
       RETURNING warehouse_id, name, location`,
      [name?.trim() ?? null, location?.trim() ?? null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'No warehouse exists with the specified ID.' });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// create a new warehouse
router.post('/', async (req: Request, res: Response) => {
  const { name, location } = req.body;

  // check mandatory info (both name and loc)
  if (typeof(name) !== 'string' ||
      typeof(location) !== 'string')  {
        return res.status(400).json({ error: 'Required data is missing or invalid.' });
  }
   const client = await pool.connect();

  // add the information to the database
  try {
    await client.query('BEGIN');

    // create the warehouse
    const result = await client.query(
      `INSERT INTO warehouse (name, location)
       VALUES ($1, $2)
       RETURNING warehouse_id`,
      [name.trim(), location.trim()]
    );
    await client.query('COMMIT');
    res.status(201).json({
      message: 'Warehouse created.',
      warehouseId: result.rows[0].warehouse_id,
    });
  }  catch (error) {
    await client.query('ROLLBACK');

    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  } 

  finally {
    client.release();
  }

});


// TODO: Should warehouse delete regardless of existing inventory, or only allow deletion if there
// are no references to this particular warehouse in the db?
router.delete('/:id', async (req: Request, res: Response) => {
  const id = req.params.id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // check if warehouse exists, return 404 if not
    const warehouseResult = await client.query(
      'SELECT warehouse_id FROM warehouse WHERE warehouse_id = $1',
      [id]
    );

    if (warehouseResult.rowCount === 0) {
      await client.query('ROLLBACK');

      return res.status(404).json({
        error: 'No warehouse exists with the specified ID.'
      });
    }

    // delete warehouse
    await client.query(
      'DELETE FROM warehouse WHERE warehouse_id = $1',
      [id]
    );

    await client.query('COMMIT');
    return res.status(204).json({message: 'The item was successfully deleted.'});

  } catch (error) {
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