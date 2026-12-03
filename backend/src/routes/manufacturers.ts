
import { pool } from "../database/db.js";
import { createLookupRouter } from "../common/commonLookupRouter.js";

const router = createLookupRouter(pool, {
  table: "manufacturer",
  idColumn: "manufacturer_id",
  entityName: "manufacturer",
  capitalName: "Manufacturer",
});

export default router;
