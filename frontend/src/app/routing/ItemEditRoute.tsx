import { useDemoInventory } from "@/demo/useDemoInventory";
import { ItemEditForm } from "@/features/inventory";
import { ItemDetailRoute } from "./ItemDetailRoute";

interface ItemEditRouteProps {
  itemId: string;
  overlay: boolean;
  onClose: () => void;
  onCancel?: () => void;
  onSaved: () => void;
  onDelete?: () => void;
}

export function ItemEditRoute({ 
  itemId,
  overlay,
  onClose,
  onCancel,
  onSaved,
  onDelete }: ItemEditRouteProps){
  const { items, warehouses, actions } = useDemoInventory();
  const item = items.find((record) => record.id === itemId);
  if (!item) return <ItemDetailRoute itemId={itemId} overlay={overlay} onClose={onClose} onDelete={onDelete ?? (() => {})} />;
  return <ItemEditForm key={itemId} item={item} warehouses={warehouses} overlay={overlay}
    onSave={(changes) => actions.updateItem(itemId, changes)} onSaved={onSaved}
    onCancel={onCancel ?? (() => {})} onClose={onClose} onDelete={onDelete ?? (() => {})}/>;
}
