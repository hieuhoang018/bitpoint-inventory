import { readdir, rename, rmdir, unlink } from "fs/promises";
import { writeFile, mkdir } from "fs/promises";
import { isValidId } from "../common/common.js";
import path from "path";

/**
 * Save an image
 * @param itemId Integer ID of item
 * @param imageName Image name as a string
 * @param image Buffer of the actual image
 * @returns True for successful image save, false for a non-successful image save.
 */
export async function saveImage(
  imagesFolderPath: string,
  itemId: string,
  imageName: string,
  image: Buffer,
): Promise<boolean> {
  if (!isValidId(itemId)) {
    console.error("The ID is invalid. ID must be integer.");
    return false;
  }

  const imageDir = resolveImagePath(imagesFolderPath, itemId);
  const imagePath = resolveImagePath(imagesFolderPath, itemId, imageName);

  if (!imageDir || !imagePath) return false;

  try {
    console.log(`Saving image ${imageName} to  file system`);
    await mkdir(imageDir, { recursive: true });
    await writeFile(imagePath, image);
    console.log("Image saved successfully");
    return true;
  } catch (error) {
    console.error("Image saving failed:", error);
    return false;
  }
}

/**
 * Delete an image
 * @param itemId Integer ID of item
 * @param imageName Image name as a string
 * @returns True for successful image deletion, false for a non-successful image deletion.
 */
export async function deleteImage(
  imagesFolderPath: string,
  itemId: string,
  imageName: string,
): Promise<boolean> {
  if (!isValidId(itemId)) {
    console.error("The ID is invalid. ID must be integer.");
    return false;
  }

  const imagePath = resolveImagePath(imagesFolderPath, itemId, imageName);

  if (!imagePath) return false;

  try {
    console.log(`Deleting image: ${imageName}`);
    await unlink(imagePath);
    return true;
  } catch (error) {
    console.error("Image deletion failed:", error);
    return false;
  }
}

/**
 * Rename an image inside an item's folder, replacing the target if it exists
 * @param itemId Integer ID of item
 * @param fromName Current image name
 * @param toName New image name
 * @returns True for successful rename, false otherwise.
 */
export async function renameImage(
  imagesFolderPath: string,
  itemId: string,
  fromName: string,
  toName: string,
): Promise<boolean> {
  if (!isValidId(itemId)) {
    console.error("The ID is invalid. ID must be integer.");
    return false;
  }

  const fromPath = resolveImagePath(imagesFolderPath, itemId, fromName);
  const toPath = resolveImagePath(imagesFolderPath, itemId, toName);

  if (!fromPath || !toPath) return false;

  try {
    console.log(`Renaming image from ${fromName} to ${toName}`);
    await rename(fromPath, toPath);
    return true;
  } catch (error) {
    console.error("Image rename failed:", error);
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
export async function cleanupImageDirectory(
  imagesFolderPath: string,
  itemId: string,
): Promise<void> {
  if (!isValidId(itemId)) {
    console.error("The ID is invalid. ID must be integer.");
    return;
  }

  const imageDirectory = resolveImagePath(imagesFolderPath, itemId);

  if (!imageDirectory) return;

  try {
    const remainingFiles = await readdir(imageDirectory);

    if (remainingFiles.length === 0) {
      console.log("Deleting empty image directory");
      await rmdir(imageDirectory);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return;
    }
    console.error("Image directory cleanup failed:", error);
  }
}

/**
 * Resolves a path relative to the images directory and checks that it stays within the directory.
 * @param imagesFolderPath Root directory where images are stored
 * @param pathSegments Additional path segments to resolve (e.g. item ID and image filename)
 * @returns The resolved absolute path if valid, otherwise null
 */
export function resolveImagePath(
  imagesFolderPath: string,
  ...pathSegments: string[]
): string | null {
  console.log("Resolving image path");
  const imagesRoot = path.resolve(imagesFolderPath) + path.sep;
  const finalPath = path.resolve(imagesRoot, ...pathSegments);

  if (!finalPath.startsWith(imagesRoot)) {
    console.error("Invalid image path", finalPath);
    return null;
  }

  return finalPath;
}
