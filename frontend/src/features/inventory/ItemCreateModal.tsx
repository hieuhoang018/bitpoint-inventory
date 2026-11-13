import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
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

const scalarFields = [
  ["name", "Item name (required)"],
  ["barcode", "Barcode"],
  ["unit", "Quantity unit"],
  ["price", "Price"],
  ["serialNumber", "Serial number"]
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
  contextWarehouseId,
  createWarehouseHref,
  manufacturers,
  deviceTypes,
  onSave,
  onSaved,
  onCancel,
}: {
  readonly warehouses: readonly WarehouseView[];
  readonly items: readonly ItemView[];
  readonly contextWarehouseId?: string;
  /** Supply only when warehouse creation is implemented by the parent. */
  readonly createWarehouseHref?: string;
  readonly manufacturers: readonly { id: number; name: string }[];
  readonly deviceTypes: readonly { id: number; name: string }[];
  readonly onSave: (values: ItemFormValues) => Promise<void>;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}) {
  const validContext =
    !contextWarehouseId ||
    warehouses.some((warehouse) => warehouse.id === contextWarehouseId);
  const [saveError, setSaveError] = useState("");
  const saving = useRef(false);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ItemFormDraft, unknown, ItemFormValues>({
    defaultValues: {
      name: "",
      barcode: "",
      price: "",
      serialNumber: "",
      manufacturerId: null,
      deviceTypeId: null,
      unit: "",
      nicknames: [{ value: "" }],
      locations: [],
    },
    resolver: zodResolver(
      createItemFormSchema(
        new Set(warehouses.map((warehouse) => warehouse.id)),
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
  const exit = useFormExit(isDirty);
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

  const manufacturerId = useWatch({
  control,
  name: "manufacturerId",
});

const deviceTypeId = useWatch({
  control,
  name: "deviceTypeId",
});

  return (
    <FormModal title="Add item" exit={exit} onCancel={onCancel}>
      <form
        className="record-form"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          if (saving.current) return;

          saving.current = true;
          setSaveError("");

          try {
            await onSave(values);
            exit.complete(onSaved);
          } catch (error) {
            console.error(error);
            setSaveError(
              "The item could not be saved. Please try again. \
              Your entries have been kept."
            );
          } finally {
            saving.current = false
          }
        }, focusErrorSummary)}
      >
        <div className="record-form__body">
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
          <fieldset className="record-form__section">
            <legend>Item information</legend>
            
            <div className="form-grid">
              {scalarFields.map(([name, label]) => (
                <FormField
                  key={name}
                  name={name}
                  label={label}
                  error={errors[name]?.message}
                >
                  <input
                    {...register(name)}
                    {...controlError(name, errors[name]?.message)}
                    required={name === "name"}
                    inputMode={name === "price" ? "decimal" : undefined}
                    autoComplete="off"
                  />
                </FormField>
              ))}
            </div>

            <FormField
              name="manufacturerId"
              label="Manufacturer"
              error={errors.manufacturerId?.message}
            >
              <Controller
                name="manufacturerId"
                control={control}
                render={({ field }) => (
                  <select
                    id="manufacturerId"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value ?? ""}
                    aria-invalid={errors.manufacturerId ? "true" : "false"}
                    aria-describedby={
                      errors.manufacturerId ? "manufacturerId-error" : undefined
                    }
                    onChange={(e) => {
                      const value = e.target.value;
                      field.onChange(value === "" ? null : Number(value));
                    }}
                  >
                    <option value="">Choose a manufacturer</option>
                    {manufacturers.map((manufacturer) => (
                      <option key={manufacturer.id} value={manufacturer.id}>
                        {manufacturer.name}
                      </option>
                    ))}
                  </select>
                )}
              />
            </FormField>

            <FormField
              name="deviceTypeId"
              label="Device type"
              error={errors.deviceTypeId?.message}
            >
              <Controller
                name="deviceTypeId"
                control={control}
                render={({ field }) => (
                  <select
                    id="deviceTypeId"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value ?? ""}
                    aria-invalid={errors.deviceTypeId ? "true" : "false"}
                    aria-describedby={
                      errors.deviceTypeId ? "deviceTypeId-error" : undefined
                    }
                    onChange={(e) => {
                      const value = e.target.value;
                      field.onChange(value === "" ? null : Number(value));
                    }}
                  >
                    <option value="">Choose a device type</option>
                    {deviceTypes.map((deviceType) => (
                      <option key={deviceType.id} value={deviceType.id}>
                        {deviceType.name}
                      </option>
                    ))}
                  </select>
                )}
              />
            </FormField>

            <p className="form-hint">
              Unit applies to every location. Use a dot for decimal amounts;
              blank quantities are not tracked. Barcode is text and may match
              another item.
            </p>
            <p className="form-hint">
              Manufacturer and device type are required when a serial number is
              entered.
            </p>
          </fieldset>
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
                    <input {...register(name)} {...controlError(name, error)} />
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
              onClick={() =>
                locations.append(
                  emptyLocation(validContext ? contextWarehouseId : ""),
                )
              }
            >
              + Add location
            </button>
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
          <p className="form-hint">
            Photograph upload is not available.
          </p>
          <ErrorSummary issues={issues} />
          {saveError && (
            <p className="form-error-summary" role="alert">
              {saveError}
            </p>
          )}
        </div>
        <footer className="form-actions">
          <button type="button" className="form-button" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="submit"
            className="form-button form-button--primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save item"}
          </button>
        </footer>
      </form>
    </FormModal>
  );
}
