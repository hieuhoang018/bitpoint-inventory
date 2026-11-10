import { Navigate } from "react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/shared/ui";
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

/** Live resources stay mounted while warehouse modals open and close. */
export function LiveApp() {
  const data = useLiveInventory();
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
  const { title, description } = getPageMeta(pageRoute);
  useRouteFocus(location, getPageMeta(route).title, origin, formOpen);

  if (route.name === "root") return <Navigate to="/items" replace />;

  return (
    <AppShell
      currentPath={formOpen ? pageLocation.pathname : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">
        Live data — connected to the backend.{" "}
        <a href="/demo.html">Open demo preview</a>
      </p>
      {notice && (
        <div className="panel stack" role="status">
          <p>
            {notice}{" "}
            {data.warehouses.state.phase === "error"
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
      {pageRoute.name === "warehouses" ? (
        <LiveWarehousesPage
          collection={data.warehouses}
          onOpenForm={openForm}
        />
      ) : pageRoute.name === "items" ? (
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
                Edit item
              </button>
            }
          />
          <div className="stack">
            <CollectionStatus label="Items" collection={data.items} />
            <CollectionStatus label="Warehouses" collection={data.warehouses} />
          </div>
        </>
      ) : (
        <FallbackPage
          title={title}
          description={
            description ?? "This screen is available in the demo preview."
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
            data.warehouses.retry();
            closeItem();
          }}
          onSaved={(message) => {
            setNotice(message);
            data.warehouses.retry();
            closeItem();
          }}
        />
      )}
    </AppShell>
  );
}
