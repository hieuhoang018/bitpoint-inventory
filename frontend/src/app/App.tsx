import { useDemoInventory } from "@/demo/useDemoInventory";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { FormRoute, isFormRoute } from "./routing/FormRoute";
import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const { location, origin, backgroundLocation, openItem, openForm, closeItem, returnAfterDelete } = useItemDetailNavigation();
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const data = useDemoInventory();
  const currentRoute = matchAppRoute(location.pathname);
  const formOpen = isFormRoute(currentRoute);
  // Direct form links use a real collection underneath the requested modal.
  const pageLocation = formOpen && !origin ? { ...location, pathname: currentRoute.name === "item-new" ? "/items" : "/warehouses", search: "", hash: "" } : backgroundLocation;
  const { title, description } = getPageMeta(matchAppRoute(pageLocation.pathname));
  const item = currentRoute.name === "item-detail" ? data.items.find((record) => record.id === currentRoute.itemId) : null;
  const pageTitle = currentRoute.name === "item-detail" ? item?.name ?? "Item no longer exists" : title;
  useRouteFocus(location, formOpen ? getPageMeta(currentRoute).title : pageTitle, origin, formOpen);

  return (
    <AppShell
      currentPath={formOpen ? pageLocation.pathname : origin ? backgroundLocation.pathname : currentRoute.name === "item-detail" ? "/items" : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      <div role="status" aria-live="polite">{notice && <div className="save-notice"><p>{notice} Changes reset on reload.</p><button className="form-button" onClick={() => setNotice("")}>Dismiss</button></div>}</div>
      <AppRoutes data={data} title={title} description={description} location={pageLocation} onOpenItem={openItem} onCloseItem={closeItem} onOpenForm={openForm} onDeleted={returnAfterDelete}/>
      {formOpen && <FormRoute key={location.pathname} route={currentRoute} search={location.search} onClose={closeItem} onSaved={(message) => { setNotice(message); closeItem(); }} />}
      {origin && currentRoute.name === "item-detail" && <ItemDetailRoute itemId={currentRoute.itemId} overlay onClose={closeItem} onDeleted={returnAfterDelete} />}
    </AppShell>
  );
}

export default App;
