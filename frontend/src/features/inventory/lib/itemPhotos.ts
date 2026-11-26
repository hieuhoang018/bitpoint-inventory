export interface PhotoUpload {
  readonly file: File;
  readonly replaces?: string;
}

export interface PhotoDraft {
  readonly uploads: readonly PhotoUpload[];
  readonly removed: readonly string[];
}

export const emptyPhotoDraft: PhotoDraft = { uploads: [], removed: [] };

export function photoRemovals(draft: PhotoDraft): string[] {
  return [
    ...new Set([
      ...draft.removed,
      ...draft.uploads.flatMap((upload) =>
        upload.replaces ? [upload.replaces] : [],
      ),
    ]),
  ];
}

export function validatePhotos(
  draft: PhotoDraft,
  saved: readonly string[] = [],
): string | null {
  if (draft.uploads.length > 10) return "Choose up to 10 new photos per save.";
  const names = new Set<string>();
  const removed = new Set(photoRemovals(draft));
  for (const { file } of draft.uploads) {
    if (!file.name || file.name.length > 255 || /[/\\]/.test(file.name))
      return "Use photo filenames of 1–255 characters without slashes.";
    if (
      !/\.(jpe?g|png|webp)$/i.test(file.name) ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    )
      return `${file.name}: choose a JPEG, PNG, or WebP image.`;
    if (file.size > 5 * 1024 * 1024)
      return `${file.name}: the maximum size is 5 MiB.`;
    if (names.has(file.name))
      return `${file.name}: another selected photo has this filename.`;
    if (saved.includes(file.name) && !removed.has(file.name))
      return `${file.name}: use Replace on the saved photo or choose a different filename.`;
    names.add(file.name);
  }
  return null;
}
