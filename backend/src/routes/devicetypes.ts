import { pool } from "../database/db.js";
import { createLookupRouter } from "../common/commonLookupRouter.js";

const router = createLookupRouter(pool, {
  table: "device_type",
  idColumn: "device_type_id",
  entityName: "device type",
  capitalName: "Device type",
});

export default router;
