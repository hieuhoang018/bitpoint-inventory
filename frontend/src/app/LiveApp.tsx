import { Navigate, useLocation, useNavigate } from "react-router";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { AppShell, PageHeader } from "@/shared/ui";
import { LiveInventoryPage } from "@/features/inventory/LiveInventoryPage";
import { CollectionStatus } from "./CollectionStatus";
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

/** Live collections stay mounted while navigating between sections. */
export function LiveApp() {
  const data = useLiveInventory();
  const location = useLocation();
  const navigate = useNavigate();
  const route = matchAppRoute(location.pathname);
  const { title, description } = getPageMeta(route);
  const isWarehouses = route.name === "warehouses";
  useRouteFocus(location, title, null);

  console.log(data);
  console.log(location);

  if (route.name === "root") return <Navigate to="/items" replace />;

  return (
    <AppShell
      currentPath={location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">
        Live data — read only. <a href="/demo.html">Open demo preview</a>
      </p>
      {route.name === "items" ? (
        <LiveInventoryPage items={data.items} warehouses={data.warehouses} />
      ) : isWarehouses ? (
        <>
          <PageHeader
            titleId="live-page-heading"
            title={title}
            description="Record browsing and changes are available in the demo preview."
            actions={
              <button
                className="form-button"
                type="button"
                disabled
                title="Unavailable in live mode"
              >
                {isWarehouses ? "Delete warehouse" : "Edit item"}
              </button>
            }
          />
          <div className="stack">
            <CollectionStatus
              label={isWarehouses ? "Warehouses" : "Items"}
              collection={isWarehouses ? data.warehouses : data.items}
            />
            <CollectionStatus
              label={isWarehouses ? "Items" : "Warehouses"}
              collection={isWarehouses ? data.items : data.warehouses}
            />
          </div>
        </>
      ) : route.name === "item-detail" ? (
        <ItemDetailRoute
          itemId={route.itemId}
          onClose={() => navigate("/items")}
          onDelete={() => navigate("/items")}
        />
      ) : (
        <FallbackPage
          title={title}
          description={
            description ?? "This screen is available in the demo preview."
          }
        />
      )}
    </AppShell>
  );
}