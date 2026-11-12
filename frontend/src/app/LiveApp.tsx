import { Navigate, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { warehouseKeys } from "@/features/warehouses/warehouse.keys";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { matchAppRoute } from "./routing/routes";
import { useLiveInventory } from "./useLiveInventory";
import { useRouteFocus } from "./useRouteFocus";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { LiveWarehouseFormRoute } from "@/features/warehouses/LiveWarehouseFormRoute";
import  { LiveAppRoutes } from "./routing/LiveAppRoutes";
import "@/shared/ui/FormModal/forms.css";
import "./App.css";
import { useNotice } from "./useNotice";
import { LiveItemEditFormRoute } from "./routing/LiveItemEditRoute";

/** Live resources stay mounted while warehouse modals open and close. */
export function LiveApp() {
  const data = useLiveInventory();
  const client = useQueryClient();
  
  const { location, origin, backgroundLocation, openItem, openForm, closeItem, editItem, returnToDetail, returnAfterDelete } = useItemDetailNavigation();
  
  const route = matchAppRoute(location.pathname);
  
  const formOpen = route.name === "warehouse-new" || route.name === "warehouse-edit";
  const isItem = route.name === "item-detail" || route.name === "item-edit";
  const modalOpen = formOpen || isItem;

  const pageLocation = 
    modalOpen && !origin
      ? { 
        ...location,
        pathname: route.name.startsWith("item-")
          ? "/items"
          : "warehouses",
        search: "", 
        hash: "", 
        state: null 
      }
      : backgroundLocation;
    
  const pageRoute = matchAppRoute(pageLocation.pathname);
  const pageMeta = getPageMeta(pageRoute);
  const routeMeta = getPageMeta(route);
  useRouteFocus(location, routeMeta.title, origin, modalOpen);

  if (route.name === "root") return <Navigate to="/items" replace />;

  const { notice, showNotice, clearNotice } = useNotice();
  
  const feedback = notice && (
    <div className="item-save-notice" role="status">
      <p>{notice}</p>
      <button
        type="button"
        onClick={() => clearNotice()}
        aria-label="Dismiss saved message"
      >
        Dismiss
      </button>
    </div>
  );

  async function savedItem() {
    //await data.items.refetch();
    showNotice("Item changed.");
    returnToDetail?.();
  }

  return (
    <AppShell
      currentPath={formOpen ? pageLocation.pathname : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: pageMeta.title }]}
    >
      <p className="demo-notice">
        Live data — connected to the backend.{" "}
        <a href="/demo.html">Open demo preview</a>
      </p>
      
      {/* Background collection pages */}
      {!modalOpen && feedback}
      <LiveAppRoutes 
        items={data.items}
        warehouses={data.warehouses}
        title={pageMeta.title}
        description={pageMeta.description}
        location={pageLocation}
        onOpenItem={openItem}
        onOpenForm={openForm}
      />

      {/* Warehouse create/edit modal */}
      {formOpen && (
        <LiveWarehouseFormRoute
          key={location.pathname}
          warehouseId={
            route.name === "warehouse-edit"
              ? route.warehouseId
              : undefined
          }
          onClose={closeItem}
          onReview={() => {
            void client.invalidateQueries({
              queryKey: warehouseKeys.all
            });
            closeItem();
          }}
          onSaved={(message) => {
            showNotice(message);
            closeItem();
          }}
        />
      )}
      {route.name === "item-detail" && (
        <ItemDetailRoute
          itemId={route.itemId}
          onClose={closeItem}
          onEdit={editItem}
          feedback={feedback}
          onDelete={async () => {
            await data.items.refetch();
            returnAfterDelete();
          }}
        />
      )}
      {route.name === "item-edit" && (
        <LiveItemEditFormRoute
          itemId={route.itemId}
          collection ={data.items}
          warehouses={data.warehouses.data ?? []}
          onClose={closeItem}
          onCancel={returnToDetail}
          onSaved={savedItem}
        />
      )}      
      </AppShell>
  );
}