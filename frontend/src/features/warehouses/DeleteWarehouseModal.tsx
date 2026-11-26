import { useId, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/shared/api/errors";
import { deleteWarehouse } from "@/shared/api/warehouse.api";
import { FormField } from "@/shared/ui/FormModal/FormFields";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import type { WarehousesQuery } from "./useWarehouses";
import { warehouseKeys } from "./warehouse.keys";
import { warehouseListOptions } from "./warehouse.queries";

export function DeleteWarehouseModal({
  collection,
  onClose,
  onRemoved,
}: {
  readonly collection: WarehousesQuery;
  readonly onClose: () => void;
  readonly onRemoved: (message: string) => void;
}) {
  const fieldId = useId();
  const client = useQueryClient();
  const [warehouseId, setWarehouseId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsCheck, setNeedsCheck] = useState(false);
  const requestInFlight = useRef(false);
  const exit = useFormExit(false, busy);
  const warehouses = collection.data ?? [];
  const selected = warehouses.find((warehouse) => warehouse.id === warehouseId);

  async function remove() {
    let message = "Warehouse deleted.";
    try {
      await deleteWarehouse(warehouseId);
    } catch (error) {
      const failure = error instanceof ApiRequestError ? error.failure : null;
      const status = failure?.kind === "http" ? failure.status : undefined;
      if (status === 404) {
        message = "Warehouse is no longer listed.";
      } else {
        const uncertain = error instanceof ApiRequestError && error.uncertain;
        setNeedsCheck(uncertain);
        setError(
          status === 409
            ? "This warehouse still contains items. Move the items to another warehouse or remove their storage locations before deleting it."
            : uncertain
              ? "The delete result could not be confirmed. Check the warehouse list before trying again."
              : "Could not delete the warehouse. Please try again.",
        );
        return;
      }
    }

    // Once deletion is confirmed, avoid displaying the removed row if the refresh fails.
    await client.cancelQueries({ queryKey: warehouseKeys.list });
    client.setQueryData(warehouseListOptions.queryKey, (current) =>
      current?.filter((warehouse) => warehouse.id !== warehouseId),
    );
    await client.invalidateQueries({ queryKey: warehouseKeys.all });
    exit.complete(() => onRemoved(message));
  }

  async function submit() {
    if (requestInFlight.current || (!needsCheck && !selected)) return;
    requestInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      if (needsCheck) {
        const result = await collection.refetch();
        if (result.isError) {
          setError("Could not check the warehouse list. Try checking again.");
        } else if (
          !result.data?.some((warehouse) => warehouse.id === warehouseId)
        ) {
          exit.complete(() => onRemoved("Warehouse is no longer listed."));
        } else {
          setNeedsCheck(false);
        }
      } else {
        await remove();
      }
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <FormModal
      title="Delete warehouse"
      compact
      busy={busy}
      exit={exit}
      onCancel={onClose}
    >
      <form
        className="record-form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="record-form__body stack">
          <FormField name={fieldId} label="Warehouse">
            <select
              id={fieldId}
              value={warehouseId}
              disabled={busy || needsCheck}
              onChange={(event) => {
                setWarehouseId(event.target.value);
                setError("");
              }}
            >
              <option value="">Choose a warehouse</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.name} ({warehouse.location})
                </option>
              ))}
            </select>
          </FormField>
          <p style={{ overflowWrap: "anywhere" }}>
            {selected && !needsCheck ? (
              <>
                Delete <strong>{selected.name}</strong> ({selected.location})?
                Deletion is permanent.
              </>
            ) : (
              "Only empty warehouses can be deleted."
            )}
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="form-button"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={
              needsCheck ? "form-button" : "form-button form-button--danger"
            }
            disabled={busy || (!needsCheck && !selected)}
          >
            {needsCheck
              ? busy
                ? "Checking…"
                : "Check warehouse list"
              : busy
                ? "Deleting…"
                : "Delete warehouse"}
          </button>
        </div>
      </form>
    </FormModal>
  );
}
