import { readdir, rmdir, unlink } from "fs/promises";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

/**
 * 
 * @param imageId Integer ID of image
 * @param imageName Image name as a string
 * @param image Buffer of the actual image
 * @returns True for successful image save, false for a non-successful image save.
 */
export async function saveImage(imageId: number, imageName: string, image: Buffer): Promise<boolean> {
    
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image saving not possible.");
        return false;
    }

    const imageDirectory = path.join(imagesFolderPath!, String(imageId));
    const imagePath = path.join(imageDirectory, imageName);
    
    try {
        await mkdir(imageDirectory, { recursive: true });
        await writeFile(imagePath, image);
        console.log("Image saved successfully");
        return true
    } catch (error) {
        console.error("Image saving failed: ", error);
        return false;
    }
}

export async function deleteImage(imageId: number, imageName: string): Promise<boolean> {
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image deletion not possible.");
        return false;
    }

    const imageDirectory = path.join(imagesFolderPath!, String(imageId));
    const imagePath = path.join(imageDirectory, imageName);

    try {
        await unlink(imagePath);
        return true;
    } catch (error) {
        console.error("Image deletion failed: ", error);
        return false;
    }
}

export async function cleanupImageDirectory(imageId: number): Promise<void> {
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image directory cleanup not possible.");
        return;
    }
    const imageDirectory = path.join(imagesFolderPath, String(imageId));
    const remainingFiles = await readdir(imageDirectory);

    try {
        if (remainingFiles.length === 0) {
            await rmdir(imageDirectory);
        }
    } catch (error) {
        console.error("Image directory cleanup failed:", error);
    }
}