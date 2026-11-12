import { pool } from "../database/db.js";
import { readFile } from "node:fs/promises";

export async function resetTestDatabase() {
    const resetSql = await readFile("src/database/sql/reset_test_db.sql", "utf8");

    const testDataSql = await readFile("src/database/sql/test_data.sql", "utf8");

    await pool.query(resetSql);
    await pool.query(testDataSql);
}
