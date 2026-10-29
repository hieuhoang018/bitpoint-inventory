import { Router, type Request, type Response } from "express";
import { readFile } from "node:fs/promises"
import path from "node:path";

export default function createImagesRouter(imagesFolderPath: string) {
    const router = Router();

    router.get("/:id/:filename", async (
        req: Request<{ id: string, filename: string}>, 
        res: Response
    ) => {
        const { id, filename } = req.params;
        const imageId = Number(id);

        if (!Number.isSafeInteger(imageId) || imageId < 1) {
            res.status(400).json({error: "Invalid image ID: " + imageId});
            return;
        }

        try {
            const imagePath = path.join(imagesFolderPath, String(imageId), filename);
            const image = await readFile(imagePath);
            res.type(path.extname(filename)).send(image);
        } catch(error) {
            const filesystemError = error as NodeJS.ErrnoException;

            if (filesystemError.code === "ENOENT" || filesystemError.code === "ENOTDIR") {
                console.error("Image not found error:\n", filesystemError);
                res.status(404).json({ error: "Image not found" });
                return;
            }

            console.error("Failed to read image:", error);
            res.status(500).json({ error: "Internal server error" });
        }
    });

    return router;
}


