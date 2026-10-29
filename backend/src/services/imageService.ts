import { writeFile, mkdir } from "fs/promises";
import path from "path";

const imagesFolderPath = process.env.IMAGES_FOLDER_PATH;

export default async function saveImage(imageId: number, imageName: string, image: Buffer): Promise<boolean> {
    
    if (!imagesFolderPath) {
        console.error("IMAGES_FOLDER_PATH environment variable not set. Image saving not possible.")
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