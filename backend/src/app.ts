import express, { NextFunction, type Request, type Response } from "express";
import cors from "cors";
import healthRouter from "./routes/health.js";
import createItemsRouter from "./routes/items.js";
import warehouseRouter from "./routes/warehouses.js";
import devicetypesRouter from "./routes/devicetypes.js";
import manufacturersRouter from "./routes/manufacturers.js";
import createImagesRouter from "./routes/images.js";
import { pool } from "./database/db.js";
import multer from "multer";

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

if (!imagesFolderPath) {
  throw new Error("IMAGES_FOLDER_PATH environment variable not set.");
}

const app = express();

// expose the pagination total so browser clients can read it
app.use(cors({ exposedHeaders: ["X-Total-Count"] }));
app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/items", createItemsRouter(pool, imagesFolderPath));
app.use("/api/warehouses", warehouseRouter);
app.use("/api/device-types", devicetypesRouter);
app.use("/api/manufacturers", manufacturersRouter);
app.use("/api/images", createImagesRouter(imagesFolderPath));

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }

  if (
    err instanceof Error &&
    err.message ===
      "Unsupported image type. Only JPG, PNG and WEBP are allowed."
  ) {
    return res.status(400).json({ error: err.message });
  }

  next(err);
});

app.use((req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

export default app;
