import { Navigate, useLocation, useNavigate } from "react-router";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { AppShell, PageHeader } from "@/shared/ui";
import { CollectionStatus } from "./CollectionStatus";
import { FallbackPage } from "./FallbackPage";
import { getPageMeta } from "./pageMeta";
import { matchAppRoute } from "./routing/routes";
import { useLiveInventory } from "./useLiveInventory";
import { useRouteFocus } from "./useRouteFocus";
import "@/shared/ui/FormModal/forms.css";
import "./App.css";

/** Live collection foundation; feature routes remain in the explicit demo. */
export function LiveApp() {
  const data = useLiveInventory();
  const location = useLocation();
  const navigate = useNavigate();
  const route = matchAppRoute(location.pathname);
  const { title, description } = getPageMeta(route);
  const isCollection = route.name === "items" || route.name === "warehouses";
  const isWarehouses = route.name === "warehouses";
  useRouteFocus(location, title, null);

  if (route.name === "root") return <Navigate to="/items" replace />;

  return (
    <AppShell
      currentPath={location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">
        Live data — read only. <a href="/demo.html">Open demo preview</a>
      </p>
      {isCollection ? (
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
