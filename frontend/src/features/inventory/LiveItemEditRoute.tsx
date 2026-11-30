import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { itemDetailOptions } from "@/features/items/useItem";
import { itemKeys } from "@/features/items/item.keys";
import { toItemView } from "@/features/items/item.mapper";
import { PhotoSaveError, saveItemPhotos } from "./lib/saveItemPhotos";
import { emptyPhotoDraft, type PhotoDraft } from "./lib/itemPhotos";
import { ApiRequestError } from "@/shared/api/errors";
import type { ItemView, WarehouseView } from "@/shared/model";
import type { ItemChanges } from "@/shared/lib/buildItemChanges";
import { FormModal } from "@/shared/ui/FormModal/FormModal";
import { useFormExit } from "@/shared/ui/FormModal/useFormExit";
import { ItemEditForm } from "./components/ItemEditForm";
import {
  useItemCatalogs,
  CatalogFeedback,
  requireCurrentCatalogs,
} from "./hooks/useItemCatalogs";
import {
  buildLiveItemPatch,
  resolveItemCatalogIds,
} from "./lib/itemCatalogPayload";
import type { InventoryItemRead } from "./api/inventoryRead";
export function LiveItemEditRoute({
  itemId,
  warehouses,
  onClose,
  onSaved,
  onCancel,
  onReview,
}: {
  readonly itemId: string;
  readonly warehouses: readonly WarehouseView[];
  readonly onClose: () => void;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
  readonly onReview: () => void;
}) {
  const client = useQueryClient();
  const catalogs = useItemCatalogs();
  const exit = useFormExit(false);
  const [entry, setEntry] = useState<{
    data?: InventoryItemRead;
    error?: unknown;
  }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await client.cancelQueries({
          queryKey: itemKeys.detail(itemId),
          exact: true,
        });
        const data = await client.fetchQuery({
          ...itemDetailOptions(itemId),
          staleTime: 0,
        });
        if (active) setEntry({ data });
      } catch (error) {
        if (active) setEntry({ error });
      }
    })();
    return () => {
      active = false;
    };
  }, [itemId, attempt, client]);
  if (
    entry.data &&
    catalogs.manufacturers.isFetched &&
    catalogs.deviceTypes.isFetched
  )
    return (
      <EditReady
        item={toItemView(entry.data, warehouses)}
        warehouses={warehouses}
        catalogs={catalogs}
        onClose={onClose}
        onCancel={onCancel}
        onSaved={onSaved}
        onReview={onReview}
      />
    );
  const missing =
    entry.error instanceof ApiRequestError &&
    entry.error.failure.kind === "http" &&
    entry.error.failure.status === 404;
  return (
    <FormModal
      title={missing ? "Item no longer exists" : "Edit item"}
      exit={exit}
      onCancel={onClose}
    >
      <div className="record-form__body stack">
        {entry.error ? (
          <>
            <p role="alert">
              {missing
                ? "This item could not be found."
                : "Could not load fresh item data. Your edit form has not been initialized."}
            </p>
            <button
              className="form-button"
              type="button"
              onClick={() => {
                setEntry({});
                setAttempt((value) => value + 1);
              }}
            >
              Retry item
            </button>
          </>
        ) : (
          <p role="status">Loading item for editing…</p>
        )}
        <button className="form-button" type="button" onClick={onClose}>
          Back to inventory
        </button>
      </div>
    </FormModal>
  );
}
function EditReady({
  item,
  warehouses,
  catalogs,
  onClose,
  onCancel,
  onSaved,
  onReview,
}: {
  readonly item: ItemView;
  readonly warehouses: readonly WarehouseView[];
  readonly catalogs: ReturnType<typeof useItemCatalogs>;
  readonly onClose: () => void;
  readonly onCancel: () => void;
  readonly onSaved: () => void;
  readonly onReview: () => void;
}) {
  const [baseline, setBaseline] = useState(() =>
    resolveItemCatalogIds(item, catalogs.data),
  );
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({
      changes,
      photos,
    }: {
      changes: ItemChanges;
      photos: PhotoDraft;
    }) => {
      requireCurrentCatalogs(
        catalogs,
        changes.manufacturerId !== baseline.manufacturerId
          ? changes.manufacturerId
          : undefined,
        changes.deviceTypeId !== baseline.deviceTypeId
          ? changes.deviceTypeId
          : undefined,
      );
      const patch = buildLiveItemPatch(changes, baseline, catalogs.data);
      try {
        await saveItemPhotos(item.id, patch, photos, baseline.images ?? []);
      } catch (error) {
        if (error instanceof PhotoSaveError && error.fieldsSaved) {
          const { locations: _locationChanges, ...scalarChanges } = changes;
          setBaseline((current) => ({ ...current, ...scalarChanges }));
          void client.invalidateQueries({ queryKey: ["items"] });
        }
        throw error;
      }
    },
    retry: false,
    networkMode: "always",
    onSuccess: async () => {
      // Refresh the inactive detail query before returning to it, too.
      // A refresh failure cannot undo an acknowledged save.
      await client
        .invalidateQueries(
          { queryKey: itemKeys.all, refetchType: "all" },
          { throwOnError: true },
        )
        .catch(() => {});
    },
  });
  return (
    <ItemEditForm
      live
      overlay
      item={baseline}
      warehouses={warehouses}
      catalogs={catalogs.data}
      onCreateReference={catalogs.add}
      onFindReference={catalogs.selectSaved}
      catalogFeedback={<CatalogFeedback queries={catalogs} />}
      onSave={(changes, photos = emptyPhotoDraft) =>
        mutation.mutateAsync({ changes, photos })
      }
      onCheckPhotos={async () => {
        const fresh = await client.fetchQuery({
          ...itemDetailOptions(item.id),
          staleTime: 0,
        });
        const current = resolveItemCatalogIds(
          toItemView(fresh, warehouses),
          catalogs.data,
        );
        setBaseline(current);
        return current;
      }}
      onSaved={onSaved}
      onCancel={onCancel}
      onClose={onClose}
      onReview={onReview}
    />
  );
}
