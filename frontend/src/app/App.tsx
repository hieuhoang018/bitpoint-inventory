import { useState } from "react";
import { demoItems, demoWarehouses } from "@/demo/fixtures";
import { InventoryPage } from "@/features/inventory";
import { WarehousesPage } from "@/features/warehouses";
import { AppShell } from "@/shared/ui";
import { FallbackPage } from "./FallbackPage";
import { getPageMeta } from "./pageMeta";
import { useNavigation } from "./routing/useNavigation";
import { useRouteFocus } from "./useRouteFocus";
import "./App.css";

function App() {
  const { route, pathname, navigate } = useNavigation();
  const [data] = useState(() => ({
    items: demoItems,
    warehouses: demoWarehouses,
  }));
  const { title, description } = getPageMeta(route);
  useRouteFocus(pathname, title);

  return (
    <AppShell
      currentPath={route.name === "root" ? "/items" : pathname}
      onNavigate={navigate}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      {route.name === "items" || route.name === "root" ? (
        <InventoryPage items={data.items} warehouses={data.warehouses} />
      ) : route.name === "warehouses" ? (
        <WarehousesPage warehouses={data.warehouses} items={data.items} />
      ) : (
        <FallbackPage
          title={title}
          description={description}
          onNavigate={navigate}
        />
      )}
    </AppShell>
  );
}

export default App;
