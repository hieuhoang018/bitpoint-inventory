import { itemIdSchema } from "@/shared/utils/schemas/item.schema"
import { useCreateItem } from "../items/hooks/useCreateItem"
import { ItemCreateModal } from "./ItemCreateModal"
import { buildItemCreatePayload, ItemFormValues } from "./lib/itemCreateForm"
import { LiveItemEditFormRoute } from "@/app/routing/LiveItemEditRoute"
import { WarehousesQuery } from "../warehouses/useWarehouses"
import { InventoryItemsQuery } from "./hooks/useInventoryItems"

export interface ItemFormRouteProps {
    readonly itemId?: string;
    readonly collection: InventoryItemsQuery;
    readonly warehouses: WarehousesQuery;
    readonly onClose: () => void;
    readonly onCancel: () => void;
    readonly onSaved: (message: string) => void;
}

export function LiveItemFormRoute({
    itemId,
    collection,
    warehouses,
    onClose,
    onCancel,
    onSaved
}: ItemFormRouteProps ){
    const create = useCreateItem();

    const handleCreate = async (values: ItemFormValues) => {
        const payload = buildItemCreatePayload(values);
        await create.mutateAsync(payload);
    }

    if (itemId === undefined) {
        return (
            <ItemCreateModal
                items={[]}
                warehouses={warehouses.data ?? []}
                manufacturers={[]}
                deviceTypes={[]}
                onSave={handleCreate}
                onCancel={onClose}
                onSaved={() => onSaved("Item created.")}
            />
        )
    }

    if (!itemIdSchema.safeParse(itemId).success) {
        return (
            <p>recovery modal invalid item link</p>
        )
    }

    return (
        <LiveItemEditFormRoute
            itemId={itemId!}
            collection={collection}
            warehouses={warehouses}
            onClose={onClose}
            onCancel={onCancel}
            onSaved={() => onSaved("Item changed.")}
        />
    );
}