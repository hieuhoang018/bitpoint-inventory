import { updateItem } from "@/shared/api/item.api";
import { ApiRequestError } from "@/shared/api/errors";
import { photoRemovals, validatePhotos, type PhotoDraft } from "./itemPhotos";

export class PhotoSaveError extends Error {
  constructor(
    readonly fieldsSaved: boolean,
    readonly uncertain: boolean,
    readonly savedMessage: string,
    cause: unknown,
    message = uncertain
      ? "Photo save could not be confirmed. Check the saved photos before retrying."
      : "Photo upload failed.",
  ) {
    super(`${fieldsSaved ? `${savedMessage} ` : ""}${message}`, { cause });
  }
}

export async function saveItemPhotos(
  id: string,
  patch: Record<string, unknown>,
  photos: PhotoDraft,
  saved: readonly string[],
) {
  const problem = validatePhotos(photos, saved);
  if (problem) throw new Error(problem);
  const files = photos.uploads.map((upload) => upload.file);
  const removeImages = photoRemovals(photos);
  const photoPatch = removeImages.length ? { removeImages } : {};
  const split =
    files.length > 0 && Object.values(patch).some((value) => value === null);
  if (split) {
    try {
      await updateItem(id, patch);
    } catch (error) {
      if (error instanceof ApiRequestError && error.uncertain)
        throw new PhotoSaveError(
          false,
          true,
          "",
          error,
          "Item details save could not be confirmed. Photo upload has not started. Check the current item before retrying.",
        );
      throw error;
    }
  }
  try {
    if (files.length || removeImages.length || Object.keys(patch).length)
      await updateItem(id, { ...(split ? {} : patch), ...photoPatch }, files);
  } catch (error) {
    if (files.length || removeImages.length)
      throw new PhotoSaveError(
        split,
        error instanceof ApiRequestError && error.uncertain,
        patch.price === null && Object.keys(patch).length === 1
          ? "Price cleared."
          : "Item details saved.",
        error,
        !files.length && !(error instanceof ApiRequestError && error.uncertain)
          ? "Photo changes failed."
          : undefined,
      );
    throw error;
  }
}
