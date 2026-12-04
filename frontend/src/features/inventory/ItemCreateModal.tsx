import {
  ReferenceNameInput,
  type ReferenceDraftState,
} from "@/features/reference-data/ReferenceNameInput";
import type { ReferenceKind } from "@/shared/utils/schemas/reference.schema";
import { MAX_ITEM_COPIES } from "@/shared/utils/schemas/item.schema";
import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ItemView, WarehouseView } from "@/shared/model";
import {
  createItemFormSchema,
  emptyLocation,
  type ItemFormDraft,
  type ItemFormValues,
} from "./lib/itemCreateForm";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import {
  FormField,
  ErrorSummary,
  controlError,
  focusErrorSummary,
  type FormIssue,
} from "@/shared/ui/FormModal/FormFields";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";

import { ItemCatalogSelect } from "./components/ItemCatalogSelect";
import type { ItemCatalogs } from "@/features/reference-data/reference.queries";
import { ApiRequestError } from "@/shared/api/errors";
import { PhotoEditor } from "./components/PhotoEditor";
import { emptyPhotoDraft, type PhotoDraft } from "./lib/itemPhotos";
import {
  itemFieldPlaceholders,
  referencePlaceholders,
} from "./lib/itemFieldPlaceholders";

const scalarFields = [
  ["name", "Item name (required)"],
  ["copies", "Number of copies"],
  ["barcode", "Barcode"],
  ["unit", "Unit"],
  ["price", "Price"],
  ["serialNumber", "Serial number"],
  ["manufacturerId", "Manufacturer"],
  ["deviceTypeId", "Device type"],
] as const;
const coordinateFields = [
  ["shelfRow", "Shelf row"],
  ["shelfBay", "Shelf bay"],
  ["shelfLocation", "Shelf location"],
  ["quantity", "Quantity"],
] as const;

export function ItemCreateModal({
  warehouses,
  items,
  catalogs = { manufacturers: [], deviceTypes: [] },
  catalogFeedback,
  onCreateReference,
  onFindReference,
  onReview,
  contextWarehouseId,
  createWarehouseHref,
  onSave,
  onSaved,
  onCancel,
}: {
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
  readonly onReview?: () => void;
  readonly warehouses: readonly WarehouseView[];
  readonly items: readonly ItemView[];
  readonly contextWarehouseId?: string;
  /** Supply only when warehouse creation is implemented by the parent. */
  readonly createWarehouseHref?: string;
  readonly onSave: (
    values: ItemFormValues,
    images?: readonly File[],
  ) => void | Promise<void>;
  readonly onSaved: (copies: number) => void;
  readonly onCancel: () => void;
}) {
  const [catalogDrafts, setCatalogDrafts] = useState<
    Record<string, ReferenceDraftState>
  >({});
  const catalogBusy = Object.values(catalogDrafts).some((draft) => draft.busy);
  const catalogDirty = Object.values(catalogDrafts).some(
    (draft) => draft.dirty,
  );
  const validContext =
    !contextWarehouseId ||
    warehouses.some((warehouse) => warehouse.id === contextWarehouseId);
  const [saveError, setSaveError] = useState("");
  const [photos, setPhotos] = useState<PhotoDraft>(emptyPhotoDraft);
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const {
    register,
    setValue,
    clearErrors,
    control,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ItemFormDraft, unknown, ItemFormValues>({
    defaultValues: {
      name: "",
      copies: 1,
      description: "",
      barcode: "",
      price: "",
      serialNumber: "",
      manufacturerId: "",
      deviceTypeId: "",
      unit: "",
      nicknames: [{ value: "" }],
      locations: [],
    },
    resolver: zodResolver(
      createItemFormSchema(
        new Set(warehouses.map((warehouse) => warehouse.id)),
        catalogs,
      ),
    ),
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldUnregister: false,
    shouldFocusError: false,
  });
  const nicknames = useFieldArray({ control, name: "nicknames" });
  const locations = useFieldArray({ control, name: "locations" });
  const locationDrafts = useWatch({ control, name: "locations" });
  const serialNumber = useWatch({ control, name: "serialNumber" });
  const copies = useWatch({ control, name: "copies" }) ?? 1;
  const multipleCopies = copies > 1;
  const hasSingleCopyDetails =
    !!serialNumber.trim() || photos.uploads.length > 0;
  const busy = pending || isSubmitting || catalogBusy;
  const locked = busy || uncertain;
  const manufacturerId = useWatch({ control, name: "manufacturerId" });
  const deviceTypeId = useWatch({ control, name: "deviceTypeId" });
  const exit = useFormExit(
    isDirty || catalogDirty || photos.uploads.length > 0,
    locked,
  );
  const issues: FormIssue[] = scalarFields.map(([name, label]) => ({
    name,
    label,
    message: errors[name]?.message,
  }));
  nicknames.fields.forEach((_, index) =>
    issues.push({
      name: `nicknames.${index}.value`,
      label: `Nickname ${index + 1}`,
      message: errors.nicknames?.[index]?.value?.message,
    }),
  );
  issues.push({
    name: "add-location",
    label: "Storage locations",
    message: errors.locations?.root?.message ?? errors.locations?.message,
  });
  locations.fields.forEach((_, index) => {
    issues.push({
      name: `locations.${index}.warehouseId`,
      label: `Location ${index + 1}: Warehouse`,
      message: errors.locations?.[index]?.warehouseId?.message,
    });
    coordinateFields.forEach(([field, label]) =>
      issues.push({
        name: `locations.${index}.${field}`,
        label: `Location ${index + 1}: ${label}`,
        message: errors.locations?.[index]?.[field]?.message,
      }),
    );
  });
  return (
    <FormModal title="Add item" busy={busy} exit={exit} onCancel={onCancel}>
      <form
        className="record-form"
        noValidate
        onSubmit={(event) =>
          handleSubmit(async (values) => {
            if (saving.current || uncertain || catalogBusy) return;
            saving.current = true;
            setPending(true);
            setSaveError("");
            try {
              await onSave(
                values,
                photos.uploads.map((upload) => upload.file),
              );
            } catch (error) {
              saving.current = false;
              const unknown =
                error instanceof ApiRequestError && error.uncertain;
              setUncertain(unknown);
              const records = values.copies > 1 ? "The items" : "The item";
              setSaveError(
                unknown
                  ? `${records} may have been saved. Review inventory before saving again. Reviewing closes this form and discards its draft.`
                  : error instanceof ApiRequestError
                    ? error.message
                    : `${records} could not be saved. Review your entries and try again.`,
              );
              return;
            } finally {
              setPending(false);
            }
            exit.complete(() => onSaved(values.copies));
          }, focusErrorSummary)(event)
        }
      >
        <fieldset
          className="record-form__body"
          disabled={locked}
          style={{ border: 0, margin: 0, minWidth: 0 }}
        >
          <p className="form-hint">
            Only a name is required. Add storage locations if needed.
          </p>
          {warehouses.length === 0 && (
            <div className="form-notice stack">
              <p>
                You can save an item without a location. Create a warehouse to
                add storage locations.
              </p>
              {createWarehouseHref && (
                <Link className="form-button" to={createWarehouseHref}>
                  Create warehouse
                </Link>
              )}
            </div>
          )}
          {!validContext && (
            <p className="form-error-summary" role="alert">
              The warehouse from this link is no longer available. Save without
              a location or choose another warehouse.
            </p>
          )}
          {[false, true].map((catalogSection) => (
            <fieldset
              key={String(catalogSection)}
              className="record-form__section"
            >
              <legend>
                {catalogSection
                  ? "Manufacturer and device type"
                  : "Item information"}
              </legend>
              {catalogSection && catalogFeedback}
              <div className="form-grid">
                {scalarFields
                  .filter(
                    ([name]) =>
                      catalogSection ===
                      (name === "manufacturerId" || name === "deviceTypeId"),
                  )
                  .map(([name, label]) => (
                    <FormField
                      key={name}
                      name={name}
                      label={label}
                      error={errors[name]?.message}
                    >
                      {name === "manufacturerId" || name === "deviceTypeId" ? (
                        <>
                          <ItemCatalogSelect
                            {...register(name)}
                            {...controlError(name, errors[name]?.message)}
                            disabled={locked}
                            currentValue={
                              name === "manufacturerId"
                                ? manufacturerId
                                : deviceTypeId
                            }
                            options={
                              name === "manufacturerId"
                                ? catalogs.manufacturers
                                : catalogs.deviceTypes
                            }
                            required={!!serialNumber.trim()}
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
                      ) : name === "copies" ? (
                        <>
                          <input
                            {...register(name, {
                              valueAsNumber: true,
                              deps: "locations",
                            })}
                            {...controlError(name, errors.copies?.message)}
                            aria-describedby={
                              errors.copies
                                ? "copies-hint copies-error"
                                : "copies-hint"
                            }
                            type="number"
                            min={1}
                            max={MAX_ITEM_COPIES}
                            step={1}
                            required
                            readOnly={hasSingleCopyDetails}
                          />
                          <p id="copies-hint" className="form-hint">
                            {hasSingleCopyDetails
                              ? "To change the copy count, clear any serial number and remove selected photos."
                              : `Choose 1–${MAX_ITEM_COPIES}. Each copy gets its own inventory ID.`}
                            {multipleCopies &&
                              " You can add serial numbers and photos to individual copies after saving."}
                          </p>
                        </>
                      ) : (
                        <input
                          {...register(name)}
                          {...controlError(name, errors[name]?.message)}
                          required={name === "name"}
                          disabled={name === "serialNumber" && copies !== 1}
                          inputMode={name === "price" ? "decimal" : undefined}
                          autoComplete="off"
                          placeholder={itemFieldPlaceholders[name]}
                        />
                      )}
                    </FormField>
                  ))}
              </div>
              {!catalogSection && (
                <FormField name="description" label="Description (optional)">
                  <textarea
                    id="description"
                    rows={3}
                    placeholder={itemFieldPlaceholders.description}
                    {...register("description")}
                  />
                </FormField>
              )}
              <p className="form-hint">
                {catalogSection
                  ? "Manufacturer and device type are required when a serial number is entered."
                  : "Unit applies to every location. Use a dot for decimal amounts; blank quantities are not tracked. Barcode is text and may match another item."}
              </p>
            </fieldset>
          ))}
          <fieldset className="record-form__section">
            <legend>Other names &amp; nicknames</legend>
            <p className="form-hint">
              Optional. Add one name per entry; commas can be part of a name.
            </p>
            {nicknames.fields.map((field, index) => {
              const name = `nicknames.${index}.value` as const;
              const error = errors.nicknames?.[index]?.value?.message;
              return (
                <div className="form-nickname" key={field.id}>
                  <FormField
                    name={name}
                    label={`Nickname ${index + 1}`}
                    error={error}
                  >
                    <input
                      {...register(name)}
                      {...controlError(name, error)}
                      placeholder={itemFieldPlaceholders.nickname}
                    />
                  </FormField>
                  <button
                    className="form-button"
                    type="button"
                    aria-label={`Remove nickname ${index + 1}`}
                    onClick={() => {
                      nicknames.remove(index);
                      requestAnimationFrame(() =>
                        document.getElementById("add-nickname")?.focus(),
                      );
                    }}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
            <button
              id="add-nickname"
              className="form-button"
              type="button"
              onClick={() => nicknames.append({ value: "" })}
            >
              + Add nickname
            </button>
          </fieldset>
          <fieldset className="record-form__section">
            <legend>Storage locations</legend>
            {multipleCopies && (
              <p className="form-hint">
                Every copy gets the same locations. Enter 1 or leave the
                quantity blank at each location.
              </p>
            )}
            {locations.fields.map((field, index) => {
              const warehouseName = `locations.${index}.warehouseId` as const;
              const warehouseError =
                errors.locations?.[index]?.warehouseId?.message;
              const suggestions = items
                .flatMap((item) => item.locations)
                .filter(
                  (location) =>
                    location.warehouseId === locationDrafts[index]?.warehouseId,
                );
              return (
                <section
                  className="form-location"
                  key={field.id}
                  aria-labelledby={`location-${field.id}`}
                >
                  <div className="form-row-heading">
                    <h3 id={`location-${field.id}`}>Location {index + 1}</h3>
                    <button
                      className="form-button"
                      type="button"
                      aria-label={`Remove location ${index + 1}`}
                      onClick={() => {
                        locations.remove(index);
                        requestAnimationFrame(() =>
                          document.getElementById("add-location")?.focus(),
                        );
                      }}
                    >
                      Remove
                    </button>
                  </div>
                  <FormField
                    name={warehouseName}
                    label="Warehouse (required)"
                    error={warehouseError}
                  >
                    <select
                      {...register(warehouseName)}
                      {...controlError(warehouseName, warehouseError)}
                      required
                    >
                      <option value="">Choose a warehouse</option>
                      {warehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name} · {warehouse.location}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <div className="form-grid">
                    {coordinateFields.map(([coordinate, label]) => {
                      const name = `locations.${index}.${coordinate}` as const;
                      const error =
                        errors.locations?.[index]?.[coordinate]?.message;
                      const list =
                        coordinate !== "quantity"
                          ? `${field.id}-${coordinate}`
                          : undefined;
                      return (
                        <FormField
                          key={coordinate}
                          name={name}
                          label={`${label}${coordinate === "quantity" ? " (optional)" : " (required)"}`}
                          error={error}
                        >
                          <input
                            {...register(name)}
                            {...controlError(name, error)}
                            required={coordinate !== "quantity"}
                            inputMode={
                              coordinate === "quantity" ? "decimal" : undefined
                            }
                            list={list}
                            placeholder={itemFieldPlaceholders[coordinate]}
                          />
                          {coordinate !== "quantity" && (
                            <datalist id={list}>
                              {[
                                ...new Set(
                                  suggestions.map(
                                    (location) => location[coordinate],
                                  ),
                                ),
                              ].map((value) => (
                                <option key={value} value={value} />
                              ))}
                            </datalist>
                          )}
                        </FormField>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            <button
              id="add-location"
              className="form-button"
              type="button"
              disabled={warehouses.length === 0}
              aria-describedby={
                warehouses.length === 0 ? "add-location-hint" : undefined
              }
              onClick={() =>
                locations.append(
                  emptyLocation(validContext ? contextWarehouseId : ""),
                )
              }
            >
              + Add location
            </button>
            {warehouses.length === 0 && (
              <p id="add-location-hint" className="form-hint">
                Add a warehouse first to assign storage locations.
              </p>
            )}
            {(errors.locations?.root?.message ?? errors.locations?.message) && (
              <p className="form-error">
                {errors.locations?.root?.message ?? errors.locations?.message}
              </p>
            )}
            <p className="form-hint">
              Shelf labels are text, for example 03 or rack-west. Suggestions
              come from recorded locations; you can enter a new label. Changing
              warehouses keeps your entered coordinates for review.
            </p>
          </fieldset>
          <PhotoEditor
            value={photos}
            onChange={setPhotos}
            disabled={locked || copies !== 1}
          />
          <ErrorSummary issues={issues} />
          {saveError && (
            <p className="form-error-summary" role="alert">
              {saveError}
            </p>
          )}
        </fieldset>
        {uncertain && (
          <button
            className="form-button"
            type="button"
            onClick={() => exit.complete(onReview ?? onCancel)}
          >
            Review inventory
          </button>
        )}
        <footer className="form-actions">
          <button
            type="button"
            className="form-button"
            disabled={locked}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="form-button form-button--primary"
            disabled={locked}
          >
            {busy ? "Saving…" : multipleCopies ? "Save copies" : "Save item"}
          </button>
        </footer>
      </form>
    </FormModal>
  );
}
