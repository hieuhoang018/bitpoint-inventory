import { Router, type Request, type Response } from "express";
import { readFile } from "node:fs/promises"
import path from "node:path";

const router = Router();

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

router.get("/:id/:filename", async (req: Request, res: Response) => {
    const { id, filename } = req.params;

    try {
        const imagePath = path.join(imagesFolderPath, id, filename);
        const image = await readFile(imagePath);
        res.type(path.extname(filename)).send(image);
    } catch {
        res.status(404).json({ error: "Image not found" });
    }
});

export default router;