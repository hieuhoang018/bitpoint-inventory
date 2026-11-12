import { readFile } from "node:fs/promises";
import { pool } from "../database/db.js";

try {
  const sql = await readFile(
    new URL("../database/sql/add_reference_data.sql", import.meta.url),
    "utf8",
  );
  await pool.query(sql);
  console.log(
    "Manufacturer and device-type tables are ready. Existing items were preserved.",
  );
} finally {
  await pool.end();
}
