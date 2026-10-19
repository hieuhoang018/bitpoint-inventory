import { useDemoInventory } from "@/demo/useDemoInventory";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import { useItemDetailNavigation } from "./routing/useItemDetailNavigation";
import { ItemDetailRoute } from "./routing/ItemDetailRoute";
import "./App.css";

function App() {
  const { location, origin, backgroundLocation, openItem, closeItem } = useItemDetailNavigation();
  const data = useDemoInventory();
  const currentRoute = matchAppRoute(location.pathname);
  const { title, description } = getPageMeta(matchAppRoute(backgroundLocation.pathname));
  const item = currentRoute.name === "item-detail" ? data.items.find((record) => record.id === currentRoute.itemId) : null;
  const pageTitle = currentRoute.name === "item-detail" ? item?.name ?? "Item no longer exists" : title;
  useRouteFocus(location, pageTitle, origin);

  return (
    <AppShell
      currentPath={origin ? backgroundLocation.pathname : currentRoute.name === "item-detail" ? "/items" : location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      <AppRoutes data={data} title={title} description={description} location={backgroundLocation} onOpenItem={openItem} onCloseItem={closeItem} />
      {origin && currentRoute.name === "item-detail" && <ItemDetailRoute itemId={currentRoute.itemId} overlay onClose={closeItem} />}
    </AppShell>
  );
}

export default App;
