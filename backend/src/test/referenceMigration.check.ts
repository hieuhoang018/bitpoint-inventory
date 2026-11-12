import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pool } from "../database/db.js";

// All names resolve to session-local temporary tables; no application rows change.
const client = await pool.connect();
try {
  await client.query("SET search_path TO pg_temp");
  await client.query(`CREATE TEMP TABLE item (manufacturer text, device_type text);
    CREATE TEMP TABLE manufacturer (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text);
    CREATE TEMP TABLE device_type (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text);`);
  const names = [
    "Acme",
    "\tAcme\n",
    "\t\n",
    "\u00a0Acme\ufeff",
    "\u00a0\ufeff",
  ];
  for (const name of names)
    await client.query("INSERT INTO item VALUES ($1, $1)", [name]);
  const sql = await readFile(
    new URL("../database/sql/add_reference_data.sql", import.meta.url),
    "utf8",
  );
  await client.query(sql);
  await client.query(sql);
  for (const table of ["manufacturer", "device_type"]) {
    const result = await client.query(`SELECT name FROM ${table}`);
    assert.deepEqual(result.rows, [{ name: "Acme" }]);
  }
  assert.deepEqual(
    (await client.query("SELECT manufacturer FROM item")).rows.map(
      (row) => row.manufacturer,
    ),
    names,
  );
  console.log(
    "Migration checks passed: whitespace normalization, deduplication, rerun safety, unchanged source items.",
  );
} finally {
  client.release();
  await pool.end();
}
