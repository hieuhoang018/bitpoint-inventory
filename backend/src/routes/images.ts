import { Router, type Request, type Response } from "express";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resolveImagePath } from "../services/imageService.js";
import { isValidId } from "../common/common.js";
import { log } from "node:console";

export default function createImagesRouter(imagesFolderPath: string) {
  const router = Router();

  router.get(
    "/:id/:filename",
    async (req: Request<{ id: string; filename: string }>, res: Response) => {
      const allowedFileExtensions = [".jpg", ".jpeg", ".png", ".webp"];
      const { id, filename } = req.params;
      const fileExtension = path.extname(filename).toLowerCase();

      if (filename !== path.basename(filename)) {
        return res.status(400).json({
          error:
            "Invalid filename. Pass the file name without '/' separators. e.g. 'filename.ext'",
        });
      }

      if (!isValidId(id)) {
        return res
          .status(400)
          .json({ error: "The ID is invalid. ID must be integer." });
      }

      if (!allowedFileExtensions.includes(fileExtension)) {
        return res.status(400).json({
          error: "Invalid file type. Allowed types: JPG, JPEG, PNG, WebP",
        });
      }

      const imagePath = resolveImagePath(imagesFolderPath, id, filename);

      if (!imagePath) {
        return res.status(400).json({ error: "Invalid image path" });
      }

      try {
        log(`Reading image from ${imagePath}`);
        const image = await readFile(imagePath);
        res.type(fileExtension).send(image);
      } catch (error) {
        const filesystemError = error as NodeJS.ErrnoException;

        if (
          filesystemError.code === "ENOENT" ||
          filesystemError.code === "ENOTDIR"
        ) {
          console.error("Image not found error:\n", filesystemError);
          res.status(404).json({ error: "Image not found" });
          return;
        }

        console.error("Failed to read image:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    },
  );

  return router;
}
