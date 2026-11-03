import { readdir, rmdir, unlink } from "fs/promises";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

/**
 * Save an image
 * @param itemId Integer ID of item
 * @param imageName Image name as a string
 * @param image Buffer of the actual image
 * @returns True for successful image save, false for a non-successful image save.
 */
export async function saveImage(itemId: number, imageName: string, image: Buffer): Promise<boolean> {
    
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image saving not possible.");
        return false;
    }

    const imageDirectory = path.join(imagesFolderPath!, String(itemId));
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

/**
 * Delete an image
 * @param itemId Integer ID of item
 * @param imageName Image name as a string
 * @returns True for successful image deletion, false for a non-successful image deletion.
 */
export async function deleteImage(itemId: number, imageName: string): Promise<boolean> {
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image deletion not possible.");
        return false;
    }

    const imageDirectory = path.join(imagesFolderPath!, String(itemId));
    const imagePath = path.join(imageDirectory, imageName);

    try {
        await unlink(imagePath);
        return true;
    } catch (error) {
        console.error("Image deletion failed: ", error);
        return false;
    }
}

/**
 * Used to clean up empty image directories as images are stored under images based on the item ID.
 * Can be used after deleting an image to check if the directory containing the image is empty.
 * Example of image location: ...imagesFolderPath/1/image.png
 * @param itemId 
 * @returns Nothing
 */
export async function cleanupImageDirectory(itemId: number): Promise<void> {
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image directory cleanup not possible.");
        return;
    }
    const imageDirectory = path.join(imagesFolderPath, String(itemId));

    try {
        const remainingFiles = await readdir(imageDirectory);
        if (remainingFiles.length === 0) {
            await rmdir(imageDirectory);
        }
    } catch (error) {
        console.error("Image directory cleanup failed:", error);
    }
}