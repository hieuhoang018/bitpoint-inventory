import { LiveReferenceDataPage } from "@/features/reference-data/LiveReferenceDataPage";
import { Navigate, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { LiveInventoryPage } from "@/features/inventory/LiveInventoryPage";
import { LiveItemCreateRoute } from "@/features/inventory/LiveItemCreateRoute";
import { LiveItemEditRoute } from "@/features/inventory/LiveItemEditRoute";
import { warehouseKeys } from "@/features/warehouses/warehouse.keys";
import { useState } from "react";
import { AppShell } from "@/shared/ui";
import { FallbackPage } from "./FallbackPage";
import { getPageMeta } from "./pageMeta";
import { matchAppRoute } from "./routing/routes";
import { useLiveInventory } from "./useLiveInventory";
import { useRouteFocus } from "./useRouteFocus";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { LiveWarehousesPage } from "@/features/warehouses/LiveWarehousesPage";
import { LiveWarehouseFormRoute } from "@/features/warehouses/LiveWarehouseFormRoute";
import "@/shared/ui/FormModal/forms.css";

export function LiveApp() {
  const data = useLiveInventory();
  const client = useQueryClient();
  const navigate = useNavigate();
  const {
    location,
    origin,
    backgroundLocation,
    openForm,
    openItem,
    closeItem,
    editItem,
    returnToDetail,
    returnAfterDelete,
  } = useItemDetailNavigation();
  const [notice, setNotice] = useState<{
    message: string;
    quiet?: boolean;
    resource: "warehouse" | "item";
    /** Set for a notice about one item; shown only on that item's details. */
    itemId?: string;
  } | null>(null);
  const route = matchAppRoute(location.pathname);
  const routeItemId =
    route.name === "item-detail" || route.name === "item-edit"
      ? route.itemId
      : undefined;
  // An item notice ends once the user leaves that item.
  if (notice?.itemId && notice.itemId !== routeItemId) setNotice(null);
  const warehouseForm =
    route.name === "warehouse-new" || route.name === "warehouse-edit";
  const itemForm = route.name === "item-new" || route.name === "item-edit";
  const modalOpen = warehouseForm || itemForm || route.name === "item-detail";
  const pageLocation =
    modalOpen && !origin
      ? {
          ...location,
          pathname: warehouseForm ? "/warehouses" : "/items",
          search: "",
          hash: "",
        }
      : backgroundLocation;
  const pageRoute = matchAppRoute(pageLocation.pathname);
  const pageMeta = getPageMeta(pageRoute);
  useRouteFocus(location, getPageMeta(route).title, origin, modalOpen);
  function reviewInventory() {
    void client.invalidateQueries({ queryKey: ["items"] });
    void navigate("/items", { replace: true });
  }
  function savedItem(message: string, itemId: string) {
    setNotice({ message, resource: "item", itemId });
  }
  const noticeRefreshFailed =
    notice?.resource === "warehouse"
      ? data.warehouses.isError
      : data.items.isError;
  const feedback = notice && (!notice.quiet || noticeRefreshFailed) && (
    <div className="panel stack" role="status">
      <p>
        {notice.message}{" "}
        {noticeRefreshFailed
          ? "Your change was saved, but the refreshed list could not be loaded. Use Retry below."
          : "Changes are saved to the server."}
      </p>
      <button
        type="button"
        className="form-button"
        onClick={() => setNotice(null)}
      >
        Dismiss
      </button>
    </div>
  );
  if (route.name === "root") return <Navigate to="/items" replace />;
  return (
    <AppShell
      catalogNavigation
      currentPath={modalOpen ? pageLocation.pathname : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: pageMeta.title }]}
    >
      {!modalOpen && feedback}
      {pageRoute.name === "reference-data" ? (
        <Navigate to="/manufacturers" replace />
      ) : pageRoute.name === "manufacturers" ||
        pageRoute.name === "device-types" ? (
        <LiveReferenceDataPage key={pageRoute.name} kind={pageRoute.name} />
      ) : pageRoute.name === "warehouses" ? (
        <LiveWarehousesPage
          collection={data.warehouses}
          items={data.items}
          onOpenForm={openForm}
        />
      ) : pageRoute.name === "items" ? (
        <LiveInventoryPage
          items={data.items}
          warehouses={data.warehouses}
          onOpenItem={openItem}
          onOpenForm={openForm}
        />
      ) : (
        <FallbackPage
          title={pageMeta.title}
          description={pageMeta.description}
        />
      )}
      {warehouseForm && (
        <LiveWarehouseFormRoute
          key={location.pathname}
          warehouseId={
            route.name === "warehouse-edit" ? route.warehouseId : undefined
          }
          onClose={closeItem}
          onReview={() => {
            void client.invalidateQueries({ queryKey: warehouseKeys.all });
            closeItem();
          }}
          onSaved={(message) => {
            setNotice({
              message,
              quiet: route.name === "warehouse-new",
              resource: "warehouse",
            });
            closeItem();
          }}
        />
      )}
      {route.name === "item-detail" && (
        <ItemDetailRoute
          key={route.itemId}
          itemId={route.itemId}
          onClose={closeItem}
          onEdit={editItem}
          feedback={notice?.itemId === route.itemId ? feedback : undefined}
          onDelete={returnAfterDelete}
        />
      )}
      {route.name === "item-new" && (
        <LiveItemCreateRoute
          warehouses={data.warehouses}
          onClose={closeItem}
          onReview={reviewInventory}
          onSaved={(copies) => {
            setNotice({
              message: copies > 1 ? `${copies} copies created.` : "Item saved.",
              resource: "item",
              quiet: copies === 1,
            });
            closeItem();
          }}
        />
      )}
      {route.name === "item-edit" && (
        <LiveItemEditRoute
          key={route.itemId}
          itemId={route.itemId}
          warehouses={data.warehouses.data ?? []}
          onClose={closeItem}
          onCancel={returnToDetail}
          onReview={reviewInventory}
          onSaved={() => {
            savedItem("Item changes saved.", route.itemId);
            returnToDetail();
          }}
        />
      )}
    </AppShell>
  );
}
