import { LiveReferenceDataPage } from "@/features/reference-data/LiveReferenceDataPage";
import { Link, Navigate, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { LiveInventoryPage } from "@/features/inventory/LiveInventoryPage";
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
import "./App.css";

/** Live resources stay mounted while warehouse modals open and close. */
export function LiveApp() {
  const data = useLiveInventory();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { location, origin, backgroundLocation, openForm, closeItem } =
    useItemDetailNavigation();
  const [notice, setNotice] = useState("");
  const route = matchAppRoute(location.pathname);
  const formOpen =
    route.name === "warehouse-new" || route.name === "warehouse-edit";
  const pageLocation =
    formOpen && !origin
      ? { ...location, pathname: "/warehouses", search: "", hash: "" }
      : backgroundLocation;
  const pageRoute = matchAppRoute(pageLocation.pathname);
  const pageMeta = getPageMeta(pageRoute);
  const routeMeta = getPageMeta(route);
  useRouteFocus(location, routeMeta.title, origin, formOpen);

  if (route.name === "root") return <Navigate to="/items" replace />;

  return (
    <AppShell
      currentPath={formOpen ? pageLocation.pathname : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: pageMeta.title }]}
    >
      <p className="demo-notice">
        Live data — connected to the backend.{" "}
        <a href="/demo.html">Open demo preview</a>
      </p>
      <p>
        <Link to="/reference-data">Manage manufacturers and device types</Link>
      </p>
      {notice && (
        <div className="panel stack" role="status">
          <p>
            {notice}{" "}
            {data.warehouses.isError
              ? "Your warehouse was saved, but the refreshed list could not be loaded. Use Retry below."
              : "Changes are saved to the server."}
          </p>
          <button
            type="button"
            className="form-button"
            onClick={() => setNotice("")}
          >
            Dismiss
          </button>
        </div>
      )}
      {pageRoute.name === "reference-data" ? (
        <LiveReferenceDataPage />
      ) : pageRoute.name === "warehouses" ? (
        <LiveWarehousesPage
          collection={data.warehouses}
          onOpenForm={openForm}
        />
      ) : pageRoute.name === "items" ? (
        <LiveInventoryPage items={data.items} warehouses={data.warehouses} />
      ) : pageRoute.name === "item-detail" ? (
        <ItemDetailRoute
          itemId={pageRoute.itemId}
          onClose={() => navigate("/items")}
          onDelete={() => navigate("/items")}
        />
      ) : (
        <FallbackPage
          title={pageMeta.title}
          description={
            pageMeta.description ??
            "This screen is available in the demo preview."
          }
        />
      )}
      {formOpen && (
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
            setNotice(message);
            closeItem();
          }}
        />
      )}
    </AppShell>
  );
}
