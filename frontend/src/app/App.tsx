import { useEffect, useState } from "react";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import { ItemEditRoute } from "./routing/ItemEditRoute";
import "./App.css";

function App() {
  const { location, origin, backgroundLocation, openItem, closeItem, editItem, returnToDetail } = useItemDetailNavigation();
  const data = useDemoInventory();
  const currentRoute = matchAppRoute(location.pathname);
  const { title, description } = getPageMeta(matchAppRoute(backgroundLocation.pathname));
  const isItem = currentRoute.name === "item-detail" || currentRoute.name === "item-edit";
  const item = isItem ? data.items.find((record) => record.id === currentRoute.itemId) : null;
  const pageTitle = currentRoute.name === "item-edit" ? "Edit item" : currentRoute.name === "item-detail" ? item?.name ?? "Item no longer exists" : title;
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 5000);
    return () => window.clearTimeout(timer);
  }, [saved]);
  const feedback = saved && <div className="item-save-notice" role="status"><p>Item changes saved in demo.</p><button type="button" onClick={() => setSaved(false)} aria-label="Dismiss saved message">Dismiss</button></div>;
  function savedItem() { setSaved(true); returnToDetail(); }
  useRouteFocus(location, pageTitle, origin);

  return (
    <AppShell
      currentPath={origin ? backgroundLocation.pathname : isItem ? "/items" : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      {!origin && feedback}
      <AppRoutes data={data} title={title} description={description} location={backgroundLocation} onOpenItem={openItem} onCloseItem={closeItem}
        onEditItem={editItem} onCancelEdit={returnToDetail} onSavedItem={savedItem} />
      {origin && currentRoute.name === "item-detail" && <ItemDetailRoute itemId={currentRoute.itemId} overlay onClose={closeItem} onEdit={editItem} feedback={feedback} />}
      {origin && currentRoute.name === "item-edit" && <ItemEditRoute itemId={currentRoute.itemId} overlay onClose={closeItem} onCancel={returnToDetail} onSaved={savedItem} />}
    </AppShell>
  );
}

export default App;
