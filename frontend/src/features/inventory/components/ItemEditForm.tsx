import {
  ReferenceNameInput,
  type ReferenceDraftState,
} from "@/features/reference-data/ReferenceNameInput";
import type { ReferenceKind } from "@/shared/utils/schemas/reference.schema";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ItemView, WarehouseView } from "@/shared/model";
import { ModalDialog } from "@/shared/ui";
import {
  buildItemChanges,
  type ItemChanges,
} from "@/shared/lib/buildItemChanges";
import {
  itemEditSchema,
  type ItemEditDraft,
} from "@/shared/utils/schemas/item-edit.schema";
import { itemEditValues } from "../lib/itemEditValues";
import {
  itemFieldPlaceholders,
  referencePlaceholders,
} from "../lib/itemFieldPlaceholders";
import { useItemEditGuard } from "../hooks/useItemEditGuard";
import { LocationList } from "./LocationList";
import { Photograph } from "./Photograph";
import "./ItemEditForm.css";
import { ItemCatalogSelect } from "./ItemCatalogSelect";
import type { ItemCatalogs } from "@/features/reference-data/reference.queries";
import { ApiRequestError } from "@/shared/api/errors";
import { PhotoEditor } from "./PhotoEditor";
import {
  emptyPhotoDraft,
  photoRemovals,
  type PhotoDraft,
} from "../lib/itemPhotos";
import { PhotoSaveError } from "../lib/saveItemPhotos";
import { getItemImageUrl } from "../api/inventoryRead";

export interface ItemEditFormProps {
  readonly onCreateReference?: (
    kind: ReferenceKind,
    name: string,
  ) => Promise<string>;
  readonly onFindReference?: (
    kind: ReferenceKind,
    name: string,
  ) => Promise<string>;
  readonly catalogs?: ItemCatalogs;
  readonly catalogFeedback?: ReactNode;
  readonly live?: boolean;
  readonly onReview?: () => void;
  readonly item: ItemView;
  readonly warehouses?: readonly WarehouseView[];
  readonly overlay: boolean;
  readonly onSave: (
    changes: ItemChanges,
    photos?: PhotoDraft,
  ) => void | Promise<void>;
  readonly onCheckPhotos?: () => Promise<ItemView>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
  readonly onClose: () => void;
  /** Presentation only until live mutation integration. */
  readonly operation?: "pending" | "rejected" | "uncertain";
}

const fields = [
  { name: "name", label: "Item name", required: true },
  { name: "barcode", label: "Barcode" },
  { name: "price", label: "Price" },
  { name: "serialNumber", label: "Serial number" },
  { name: "unit", label: "Unit" },
  { name: "description", label: "Description" },
  { name: "manufacturerId", label: "Manufacturer" },
  { name: "deviceTypeId", label: "Device type" },
] as const;

export function ItemEditForm({
  item,
  warehouses,
  catalogs = { manufacturers: [], deviceTypes: [] },
  catalogFeedback,
  onCreateReference,
  onFindReference,
  live = false,
  onReview,
  onCheckPhotos,
  overlay,
  onSave,
  onSaved,
  onCancel,
  onClose,
  operation,
}: ItemEditFormProps) {
  const [catalogDrafts, setCatalogDrafts] = useState<
    Record<string, ReferenceDraftState>
  >({});
  const catalogBusy = Object.values(catalogDrafts).some((draft) => draft.busy);
  const catalogDirty = Object.values(catalogDrafts).some(
    (draft) => draft.dirty,
  );
  const [baseline, setBaseline] = useState(item);
  const [photos, setPhotos] = useState<PhotoDraft>(emptyPhotoDraft);
  const photosDirty = photos.uploads.length > 0 || photos.removed.length > 0;
  const [photoRetry, setPhotoRetry] = useState(false);
  const [savedFieldsMessage, setSavedFieldsMessage] = useState("");
  const [photoUnknown, setPhotoUnknown] = useState(false);
  const [checkedItem, setCheckedItem] = useState<ItemView | null>(null);
  const schema = useMemo(
    () => itemEditSchema(baseline.price, baseline),
    [baseline],
  );
  const {
    register,
    setValue,
    clearErrors,
    control,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = useForm<ItemEditDraft>({
    defaultValues: itemEditValues(baseline),
    resolver: zodResolver(schema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldUnregister: false,
    shouldFocusError: false,
  });
  const values = useWatch({ control });
  const nicknameFields = useFieldArray({ control, name: "nicknames" });
  const locationFields = useFieldArray({ control, name: "locations" });
  const [saveError, setSaveError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wasBlocked = useRef(false);
  const id = useId();
  const titleId = `${id}-title`;
  const protectedOperation =
    catalogBusy ||
    pending ||
    uncertain ||
    isSubmitting ||
    operation === "pending" ||
    operation === "uncertain";
  const { blocker, returnFocus, release } = useItemEditGuard(
    isDirty || catalogDirty || photosDirty,
    protectedOperation,
  );
  const blocked = blocker.state === "blocked";
  const stale = JSON.stringify(item) !== JSON.stringify(baseline);
  const Heading = overlay ? "h2" : "h1";
  const SectionHeading = overlay ? "h3" : "h2";
  const errorFields = fields.filter((field) => errors[field.name]);
  const validDraft = schema.safeParse(values);
  // Invalid changed drafts can submit so validation can explain the problem.
  const hasChanges =
    photosDirty ||
    (validDraft.success
      ? Object.keys(buildItemChanges(validDraft.data, baseline)).length > 0
      : isDirty);
  const failure =
    saveError ??
    (operation === "rejected"
      ? "The change was rejected. Review the fields and try again."
      : null);

  useLayoutEffect(() => {
    if (blocked) keepRef.current?.focus();
    else if (wasBlocked.current) {
      (returnFocus.current?.isConnected
        ? returnFocus.current
        : titleRef.current
      )?.focus({ preventScroll: true });
    }
    wasBlocked.current = blocked;
  }, [blocked, returnFocus]);

  useLayoutEffect(() => {
    if (submitCount > 0 && errorFields.length > 0) summaryRef.current?.focus();
    // Focus on each submission, not on each keystroke while repairing errors.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitCount]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || protectedOperation || !hasChanges) return;
    submitLock.current = true;
    try {
      await handleSubmit(async (draft) => {
        const changes = buildItemChanges(draft, baseline);
        if (!Object.keys(changes).length && !photosDirty) return;
        try {
          setPending(true);
          setSaveError(null);
          if (live) await onSave(changes, photos);
          else await onSave(changes);
        } catch (error) {
          if (error instanceof PhotoSaveError) {
            if (error.fieldsSaved) {
              const { locations: _locationChanges, ...scalarChanges } = changes;
              setBaseline((current) => ({ ...current, ...scalarChanges }));
              reset(draft);
              setSavedFieldsMessage(error.savedMessage);
            }
            setPhotoRetry(true);
            setPhotoUnknown(error.uncertain);
            setUncertain(error.uncertain);
            setCheckedItem(null);
            setSaveError(
              !error.fieldsSaved && savedFieldsMessage
                ? `${savedFieldsMessage} ${error.message}`
                : error.message,
            );
            setPending(false);
            return;
          }
          setUncertain(error instanceof ApiRequestError && error.uncertain);
          setSaveError(
            error instanceof ApiRequestError
              ? error.message
              : "The changes could not be saved. Your entries have been kept. Review them and try again.",
          );
          setPending(false);
          return;
        }
        setPending(false);
        release();
        reset(draft);
        onSaved();
      })(event);
    } finally {
      submitLock.current = false;
    }
  }

  const confirmation = (
    <section className="item-edit__confirmation" hidden={!blocked}>
      <h2 id={blocked ? titleId : undefined} tabIndex={-1}>
        {protectedOperation
          ? "Save still needs attention"
          : "Discard unsaved changes?"}
      </h2>
      <p>
        {protectedOperation
          ? "The save has not been resolved. Stay here to review its outcome."
          : "Your unsaved changes will be lost if you leave this form."}
      </p>
      <div className="item-edit__actions">
        <button
          ref={keepRef}
          type="button"
          onClick={() => blocker.state === "blocked" && blocker.reset()}
        >
          Keep editing
        </button>
        {!protectedOperation && (
          <button
            type="button"
            className="item-edit__danger"
            onClick={() => {
              if (blocker.state === "blocked") {
                reset(itemEditValues(baseline));
                blocker.proceed();
              }
            }}
          >
            Discard changes
          </button>
        )}
      </div>
    </section>
  );

  const form = (
    <article
      className={`item-edit item-edit--${overlay ? "dialog" : "page"}`}
      hidden={blocked}
    >
      <header className="item-edit__header">
        <div>
          <p className="text-muted">Item ID {baseline.id}</p>
          <Heading
            ref={titleRef}
            id={blocked ? undefined : titleId}
            tabIndex={-1}
          >
            Edit item
          </Heading>
        </div>
        <button type="button" onClick={onClose} disabled={protectedOperation}>
          {overlay ? "Close" : "Back to all items"}
        </button>
      </header>
      <form
        noValidate
        onSubmit={submit}
        className="item-edit__form"
        aria-busy={protectedOperation || undefined}
      >
        <div className="item-edit__body">
          {overlay && !live && (
            <p className="text-muted">Demo data — changes reset on reload</p>
          )}
          {stale && (
            <section className="item-edit__notice" role="status">
              <p>
                This item has changed since you started editing. Your entries
                have been kept.
              </p>
              <button
                type="button"
                disabled={protectedOperation}
                onClick={() => {
                  setBaseline(item);
                  reset(itemEditValues(item));
                  setPhotos(emptyPhotoDraft);
                  setPhotoRetry(false);
                  setSaveError(null);
                  setSavedFieldsMessage("");
                  setFocus("name");
                }}
              >
                Reload and discard
              </button>
            </section>
          )}
          {[false, true].map((catalogSection) => (
            <fieldset
              key={String(catalogSection)}
              className={`item-edit__fields${catalogSection ? " item-edit__fields--catalogs" : ""}`}
              disabled={protectedOperation}
            >
              <legend>
                {catalogSection
                  ? "Manufacturer and device type"
                  : "Item information"}
              </legend>
              {catalogSection && catalogFeedback && (
                <section className="item-edit__catalogs">
                  {catalogFeedback}
                </section>
              )}
              {fields
                .filter(
                  ({ name }) =>
                    catalogSection ===
                    (name === "manufacturerId" || name === "deviceTypeId"),
                )
                .map(({ name, label }) => {
                  const hintId =
                    name === "price" || name === "unit"
                      ? `${id}-${name}-hint`
                      : undefined;
                  const error = errors[name];
                  return (
                    <div
                      className={`item-edit__field${name === "name" ? " item-edit__field--name" : ""}`}
                      key={name}
                    >
                      <label htmlFor={`${id}-${name}`}>
                        {label}
                        {name === "name" ? " (required)" : " (optional)"}
                      </label>
                      {name === "manufacturerId" || name === "deviceTypeId" ? (
                        <>
                          <ItemCatalogSelect
                            {...register(name)}
                            id={`${id}-${name}`}
                            aria-invalid={!!error}
                            aria-describedby={
                              error ? `${id}-${name}-error` : undefined
                            }
                            currentValue={values[name] ?? ""}
                            currentName={
                              name === "manufacturerId"
                                ? baseline.manufacturer
                                : baseline.deviceType
                            }
                            options={
                              name === "manufacturerId"
                                ? catalogs.manufacturers
                                : catalogs.deviceTypes
                            }
                          />
                          {onCreateReference && (
                            <ReferenceNameInput
                              label={`New ${name === "manufacturerId" ? "manufacturer" : "device type"}`}
                              buttonLabel={`Add ${name === "manufacturerId" ? "manufacturer" : "device type"}`}
                              placeholder={
                                name === "manufacturerId"
                                  ? referencePlaceholders.manufacturer
                                  : referencePlaceholders.deviceType
                              }
                              onStateChange={(state) =>
                                setCatalogDrafts((previous) => ({
                                  ...previous,
                                  [name]: state,
                                }))
                              }
                              onSave={async (value) => {
                                const id = await onCreateReference(
                                  name === "manufacturerId"
                                    ? "manufacturers"
                                    : "device-types",
                                  value,
                                );
                                setValue(name, id, { shouldDirty: true });
                                clearErrors(name);
                              }}
                              onReview={
                                onFindReference
                                  ? async (value) => {
                                      const id = await onFindReference(
                                        name === "manufacturerId"
                                          ? "manufacturers"
                                          : "device-types",
                                        value,
                                      );
                                      setValue(name, id, { shouldDirty: true });
                                      clearErrors(name);
                                    }
                                  : undefined
                              }
                            />
                          )}
                        </>
                      ) : name === "description" ? (
                        <textarea
                          {...register(name)}
                          id={`${id}-${name}`}
                          rows={3}
                          placeholder={itemFieldPlaceholders.description}
                          aria-invalid={!!error}
                          aria-describedby={
                            error ? `${id}-${name}-error` : undefined
                          }
                        />
                      ) : (
                        <input
                          {...register(name)}
                          id={`${id}-${name}`}
                          type="text"
                          required={name === "name"}
                          inputMode={name === "price" ? "decimal" : undefined}
                          placeholder={itemFieldPlaceholders[name]}
                          aria-invalid={!!error}
                          aria-describedby={
                            [hintId, error ? `${id}-${name}-error` : null]
                              .filter(Boolean)
                              .join(" ") || undefined
                          }
                        />
                      )}
                      {name === "price" && (
                        <p id={hintId} className="text-muted">
                          Use a dot as the decimal separator.
                        </p>
                      )}
                      {name === "unit" && (
                        <p id={hintId} className="text-muted">
                          This label applies to quantities at every location;
                          amounts are not converted.
                        </p>
                      )}
                      {error && (
                        <p
                          className="item-edit__error"
                          id={`${id}-${name}-error`}
                        >
                          {error.message}
                        </p>
                      )}
                    </div>
                  );
                })}
            </fieldset>
          ))}
          <fieldset
            className="item-edit__readonly item-edit__nicknames"
            disabled={protectedOperation}
          >
            <legend>Other names &amp; nicknames</legend>
            <p className="text-muted">
              Optional. Add one name per entry; commas can be part of a name.
            </p>
            {nicknameFields.fields.length === 0 && (
              <p className="text-muted">No nicknames set.</p>
            )}
            {nicknameFields.fields.map((field, index) => (
              <div className="form-nickname" key={field.id}>
                <div className="item-edit__field">
                  <label htmlFor={`${id}-nickname-${index}`}>
                    Nickname {index + 1}
                  </label>
                  <input
                    id={`${id}-nickname-${index}`}
                    {...register(`nicknames.${index}.value`)}
                    autoComplete="off"
                  />
                </div>
                <button
                  className="form-button"
                  type="button"
                  aria-label={`Remove nickname ${index + 1}`}
                  onClick={() => {
                    nicknameFields.remove(index);
                    requestAnimationFrame(() =>
                      document.getElementById(`${id}-add-nickname`)?.focus(),
                    );
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              id={`${id}-add-nickname`}
              className="form-button"
              type="button"
              onClick={() => nicknameFields.append({ value: "" })}
            >
              + Add nickname
            </button>
          </fieldset>
          <fieldset
            className="item-edit__readonly item-edit__locations"
            disabled={protectedOperation}
          >
            <legend>Storage locations</legend>
            {!live && (
              <LocationList
                locations={baseline.locations}
                unit={baseline.unit}
                warehouses={warehouses ?? []}
              />
            )}
            {live && locationFields.fields.length === 0 && (
              <p className="text-muted">No storage locations assigned.</p>
            )}
            {live &&
              locationFields.fields.map((field, index) => (
                <section className="form-location" key={field.id}>
                  <h3>Location {index + 1}</h3>
                  <div className="item-edit__field">
                    <label htmlFor={`${id}-warehouse-${index}`}>
                      Warehouse
                    </label>
                    <select
                      id={`${id}-warehouse-${index}`}
                      {...register(`locations.${index}.warehouseId`)}
                      required
                    >
                      <option value="">Choose a warehouse</option>
                      {(warehouses ?? []).map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name} · {warehouse.location}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-grid">
                    {(
                      [
                        ["shelfRow", "Shelf row"],
                        ["shelfBay", "Shelf bay"],
                        ["shelfLocation", "Position"],
                        [
                          "quantity",
                          `Quantity${values.unit ? ` (${values.unit})` : ""}`,
                        ],
                      ] as const
                    ).map(([name, label]) => (
                      <div className="item-edit__field" key={name}>
                        <label htmlFor={`${id}-${name}-${index}`}>
                          {label}
                        </label>
                        <input
                          id={`${id}-${name}-${index}`}
                          {...register(`locations.${index}.${name}`)}
                          required={name !== "quantity"}
                          inputMode={
                            name === "quantity" ? "decimal" : undefined
                          }
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            {live && (
              <button
                type="button"
                className="form-button"
                disabled={
                  !warehouses?.length ||
                  locationFields.fields.some((field) => !field.locationId)
                }
                onClick={() =>
                  locationFields.append({
                    warehouseId: "",
                    shelfRow: "",
                    shelfBay: "",
                    shelfLocation: "",
                    quantity: "",
                  })
                }
              >
                + Add location
              </button>
            )}
          </fieldset>
          {live ? (
            <PhotoEditor
              itemId={baseline.id}
              saved={baseline.images ?? []}
              revision={baseline.imageRevision}
              value={photos}
              onChange={setPhotos}
              disabled={protectedOperation}
            />
          ) : (
            <section className="item-edit__readonly">
              <SectionHeading>Photograph</SectionHeading>
              <p className="text-muted">
                Uploading or removing photographs is not available yet.
              </p>
              <Photograph
                path={baseline.photographPath}
                itemName={baseline.name}
              />
            </section>
          )}
          {errorFields.length > 0 && (
            <div
              ref={summaryRef}
              tabIndex={-1}
              className="item-edit__errors"
              aria-labelledby={`${id}-errors-title`}
            >
              <SectionHeading id={`${id}-errors-title`}>
                Review the following fields
              </SectionHeading>
              <ul>
                {errorFields.map(({ name, label }) => (
                  <li key={name}>
                    <a
                      href={`#${id}-${name}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setFocus(name);
                      }}
                    >
                      {label}: {errors[name]?.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {failure && (
            <p className="item-edit__errors" role="alert">
              {failure}
            </p>
          )}
          {photoUnknown && onCheckPhotos && (
            <section className="stack" aria-label="Check saved photos">
              <button
                type="button"
                disabled={pending}
                onClick={async () => {
                  setPending(true);
                  setCheckedItem(null);
                  try {
                    setCheckedItem(await onCheckPhotos());
                  } catch {
                    setSaveError(
                      "Could not check the saved photos. Try checking again.",
                    );
                  } finally {
                    setPending(false);
                  }
                }}
              >
                Check saved photos
              </button>
              {checkedItem && (
                <>
                  <SectionHeading>Current saved item</SectionHeading>
                  <dl className="item-details__metadata">
                    {fields.map(({ name, label }) => (
                      <div key={name}>
                        <dt>{label}</dt>
                        <dd>
                          {itemEditValues(checkedItem)[name] || "Not set"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    Review the current item and photos. Retrying will replace
                    any saved photos with the selected filenames and apply
                    pending removals.
                  </p>
                  {(checkedItem.images ?? []).map((filename) => (
                    <Photograph
                      key={filename}
                      path={getItemImageUrl(
                        checkedItem.id,
                        filename,
                        checkedItem.imageRevision,
                      )}
                      itemName={`Saved ${filename}`}
                    />
                  ))}
                  {!checkedItem.images?.length && <p>No saved photos.</p>}
                  <button
                    type="button"
                    onClick={() => {
                      setBaseline(checkedItem);
                      reset(itemEditValues(checkedItem));
                      setPhotos(emptyPhotoDraft);
                      setUncertain(false);
                      setPhotoUnknown(false);
                      setPhotoRetry(false);
                      setSaveError(null);
                      setSavedFieldsMessage("");
                    }}
                  >
                    Use current server item
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const saved = checkedItem.images ?? [];
                      setBaseline(checkedItem);
                      setPhotos({
                        uploads: photos.uploads.map(({ file }) => ({ file })),
                        removed: [
                          ...new Set([
                            ...photoRemovals(photos),
                            ...photos.uploads.map((upload) => upload.file.name),
                          ]),
                        ].filter((name) => saved.includes(name)),
                      });
                      setUncertain(false);
                      setPhotoUnknown(false);
                      setSaveError(null);
                    }}
                  >
                    Allow retry of pending photos
                  </button>
                </>
              )}
            </section>
          )}
          {uncertain && !photoUnknown && (
            <button
              className="form-button"
              type="button"
              onClick={() => {
                release();
                (onReview ?? onCancel)();
              }}
            >
              Review inventory
            </button>
          )}
          {(operation === "uncertain" || uncertain) && (
            <p className="item-edit__notice" role="status">
              The result could not be confirmed. Check the current record before
              retrying. Saving and leaving are unavailable until the outcome is
              reviewed.
            </p>
          )}
        </div>
        <footer className="item-edit__footer">
          <div className="item-edit__actions">
            <button
              type="button"
              onClick={onCancel}
              disabled={protectedOperation}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="item-edit__primary"
              disabled={protectedOperation || !hasChanges}
            >
              {pending || isSubmitting || operation === "pending"
                ? "Saving…"
                : photoRetry &&
                    photosDirty &&
                    validDraft.success &&
                    Object.keys(buildItemChanges(validDraft.data, baseline))
                      .length === 0
                  ? photos.uploads.length
                    ? "Retry photo upload"
                    : "Retry photo changes"
                  : "Save changes"}
            </button>
          </div>
          <p className="text-muted" role="status">
            {isSubmitting || operation === "pending"
              ? "Saving item changes…"
              : operation === "uncertain"
                ? "Save outcome needs review."
                : !hasChanges
                  ? "No changes to save."
                  : live
                    ? "Save changes to update this item on the server."
                    : "Save changes to update this demo session."}
          </p>
        </footer>
      </form>
    </article>
  );

  return overlay ? (
    <ModalDialog
      open
      title={blocked ? "Discard unsaved changes?" : "Edit item"}
      titleId={titleId}
      busy={protectedOperation}
      closePolicy={protectedOperation ? "blocked" : "allow"}
      onRequestClose={() => (blocked ? blocker.reset?.() : onCancel())}
    >
      {form}
      {confirmation}
    </ModalDialog>
  ) : (
    <>
      {form}
      <ModalDialog
        open={blocked}
        title="Discard unsaved changes?"
        titleId={titleId}
        initialFocusRef={keepRef}
        returnFocusRef={returnFocus}
        fallbackFocusRef={titleRef}
        busy={false}
        closePolicy="allow"
        onRequestClose={() => blocker.reset?.()}
      >
        {confirmation}
      </ModalDialog>
    </>
  );
}
