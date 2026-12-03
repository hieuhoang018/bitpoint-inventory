
import { Router, type Request, type Response } from "express";
import type { Pool } from "pg";
import { log } from "node:console";
import { isValidId } from "./common.js";

type LookupConfig = {
  table: string;
  idColumn: string;
  entityName: string;
  capitalName: string;
};

function isDatabaseError(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

function validateName(name: unknown): name is string {
  return typeof name === "string" && name.trim().length > 0;
}

export function createLookupRouter(
  pool: Pool,
  config: LookupConfig,
) {
  const router = Router();
  const { table, idColumn, entityName, capitalName } = config;

  // get all
  router.get("/", async (_req: Request, res: Response) => {
    try {
      log(`Executing ${entityName} GET query for all entries`);

      const result = await pool.query(`SELECT * FROM ${table}`);

      return res.json(result.rows);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // get only id
  router.get("/:id", async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        error: "The ID is invalid. ID must be integer.",
      });
    }

    try {
      console.log(`Getting ${entityName} with ID ${id}`);

      const result = await pool.query(
        `SELECT * FROM ${table} WHERE ${idColumn} = $1`,
        [id],
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: `${capitalName} not found.`,
        });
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

    if (!validateName(name)) {
      return res.status(400).json({
        error: "Name data is invalid or missing.",
      });
    }

    try {
      const existing = await pool.query(
        `SELECT * FROM ${table} WHERE name = $1`,
        [name.trim()],
      );

      if (existing.rows.length > 0) {
        return res.status(400).json({
          error: `${capitalName} with this name already exists.`,
        });
      }

      log(`Inserting new ${entityName}: ${name}`);

      const result = await pool.query(
        `INSERT INTO ${table} (name)
         VALUES ($1)
         RETURNING ${idColumn}, name`,
        [name.trim()],
      );

      return res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: "Internal server error",
      });
    }
  });

  router.patch(
    "/:id",
    async (req: Request<{ id: string }>, res: Response) => {
      const { id } = req.params;
      const { name } = req.body;

      if (!isValidId(id)) {
        return res.status(400).json({
          error: "The ID is invalid. ID must be integer.",
        });
      }

      if (!validateName(name)) {
        return res.status(400).json({
          error: "Name data is invalid or missing.",
        });
      }

      try {
        const result = await pool.query(
          `UPDATE ${table}
           SET name = $1
           WHERE ${idColumn} = $2
           RETURNING ${idColumn}`,
          [name.trim(), id],
        );

        if (result.rows.length === 0) {
          return res.status(404).json({
            error: `No ${entityName} exists with the specified ID.`,
          });
        }

        log(`Updating ${entityName} ${id} to ${name}`);

        return res.status(200).json({
          message: `The ${entityName} was successfully updated.`,
        });
      } catch (error) {
        if (isDatabaseError(error, "23505")) {
          return res.status(409).json({
            error: `${capitalName} with this name already exists.`,
          });
        }

        console.error(error);
        return res.status(500).json({
          error: "Internal server error",
        });
      }
    },
  );

  router.delete(
    "/:id",
    async (req: Request<{ id: string }>, res: Response) => {
      const { id } = req.params;

      if (!isValidId(id)) {
        return res.status(400).json({
          error: "The ID is invalid. ID must be integer.",
        });
      }

      try {
        log(`Deleting ${entityName} with ID ${id}`);
        const result = await pool.query(
          `DELETE FROM ${table}
           WHERE ${idColumn} = $1
           RETURNING ${idColumn}`,
          [id],
        );

        if (result.rows.length === 0) {
          return res.status(404).json({
            error: `No ${entityName} exists with the specified ID.`,
          });
        }

        return res.sendStatus(204);
      } catch (error) {
        if (isDatabaseError(error, "23503")) {
          return res.status(409).json({
            error: `Cannot delete ${entityName} because it is referenced by existing items.`,
          });
        }

        console.error(error);
        return res.status(500).json({
          error: "Internal server error",
        });
      }
    },
  );

  return router;
}
