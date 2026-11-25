import { useEffect, useId, useRef, useState } from "react";
import { getItemImageUrl } from "../api/inventoryRead";
import {
  photoRemovals,
  validatePhotos,
  type PhotoDraft,
} from "../lib/itemPhotos";
import { Photograph } from "./Photograph";
import "./PhotoEditor.css";

function FilePreview({ file }: { readonly file: File }) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const next = URL.createObjectURL(file);
    if (preview.current) preview.current.src = next;
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <img
      ref={preview}
      className="photo-editor__preview"
      alt={`Selected ${file.name}`}
    />
  );
}

export function PhotoEditor({
  itemId,
  saved = [],
  revision,
  value,
  onChange,
  disabled = false,
}: {
  readonly itemId?: string;
  readonly saved?: readonly string[];
  readonly revision?: string;
  readonly value: PhotoDraft;
  readonly onChange: (value: PhotoDraft) => void;
  readonly disabled?: boolean;
}) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const removals = photoRemovals(value);
  function change(next: PhotoDraft) {
    const problem = validatePhotos(next, saved);
    setError(problem);
    if (!problem) onChange(next);
  }
  return (
    <fieldset className="photo-editor" disabled={disabled}>
      <legend>Photos</legend>
      <p id={`${id}-hint`}>
        JPEG, PNG, or WebP. Up to 10 new photos per save, 5 MiB each.
      </p>
      <label htmlFor={id}>Add photos</label>
      <input
        id={id}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        aria-describedby={`${id}-hint ${id}-error`}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length)
            change({
              ...value,
              uploads: [...value.uploads, ...files.map((file) => ({ file }))],
            });
          event.target.value = "";
        }}
      />
      <p id={`${id}-error`} role={error ? "alert" : undefined}>
        {error}
      </p>
      <ul className="photo-editor__grid">
        {saved.map((filename) => (
          <li key={filename} className="photo-editor__card">
            <Photograph
              path={getItemImageUrl(itemId!, filename, revision)}
              itemName={filename}
            />
            <span>{filename}</span>
            {removals.includes(filename) ? (
              <>
                <p>
                  {value.uploads.some((upload) => upload.replaces === filename)
                    ? "Replacement pending"
                    : "Removal pending"}
                </p>
                <button
                  type="button"
                  className="form-button"
                  aria-label={`Undo changes to ${filename}`}
                  onClick={() =>
                    change({
                      removed: value.removed.filter(
                        (name) => name !== filename,
                      ),
                      uploads: value.uploads.filter(
                        (upload) => upload.replaces !== filename,
                      ),
                    })
                  }
                >
                  Undo
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="form-button"
                  aria-label={`Remove saved ${filename}`}
                  onClick={() =>
                    change({ ...value, removed: [...value.removed, filename] })
                  }
                >
                  Remove
                </button>
                <label>
                  Replace {filename}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file)
                        change({
                          ...value,
                          uploads: [
                            ...value.uploads,
                            { file, replaces: filename },
                          ],
                        });
                      event.target.value = "";
                    }}
                  />
                </label>
              </>
            )}
          </li>
        ))}
        {value.uploads.map((upload, index) => (
          <li key={upload.file.name} className="photo-editor__card">
            <FilePreview file={upload.file} />
            <span>{upload.file.name}</span>
            <p>
              {upload.replaces ? `Replaces ${upload.replaces}` : "New photo"}
            </p>
            <button
              type="button"
              className="form-button"
              aria-label={`Remove selected ${upload.file.name}`}
              onClick={() =>
                change({
                  ...value,
                  uploads: value.uploads.filter((_, i) => i !== index),
                })
              }
            >
              Remove selection
            </button>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
