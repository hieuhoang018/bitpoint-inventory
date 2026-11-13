import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WarehousesQuery } from "@/features/warehouses/useWarehouses";
import { createItem } from "@/shared/api/item.api";
import { ItemCreateModal } from "./ItemCreateModal";
import { buildLiveItemCreatePayload } from "./lib/itemCatalogPayload";
import {
  useItemCatalogs,
  CatalogFeedback,
  requireCurrentCatalogs,
} from "./hooks/useItemCatalogs";
import type { ItemFormValues } from "./lib/itemCreateForm";
export function LiveItemCreateRoute({
  warehouses,
  onClose,
  onSaved,
  onReview,
}: {
  readonly warehouses: WarehousesQuery;
  readonly onClose: () => void;
  readonly onSaved: () => void;
  readonly onReview: () => void;
}) {
  const catalogs = useItemCatalogs();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (values: ItemFormValues) => {
      requireCurrentCatalogs(
        catalogs,
        values.manufacturerId,
        values.deviceTypeId,
      );
      return createItem(buildLiveItemCreatePayload(values, catalogs.data));
    },
    retry: false,
    networkMode: "always",
    onSuccess: async () => {
      await client
        .invalidateQueries({ queryKey: ["items"] }, { throwOnError: true })
        .catch(() => {});
    },
  });
  return (
    <ItemCreateModal
      live
      warehouses={warehouses.data ?? []}
      items={[]}
      catalogs={catalogs.data}
      onCreateReference={catalogs.add}
      onFindReference={catalogs.selectSaved}
      catalogFeedback={
        <>
          <CatalogFeedback queries={catalogs} />
          {warehouses.isError && (
            <p role="alert">
              Warehouses could not be loaded. You can create an item without a
              location.
            </p>
          )}
        </>
      }
      onSave={(values) => mutation.mutateAsync(values)}
      onSaved={onSaved}
      onCancel={onClose}
      onReview={onReview}
    />
  );
}
