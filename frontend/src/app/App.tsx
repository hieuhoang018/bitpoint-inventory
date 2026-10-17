import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router"
import { demoItems, demoWarehouses } from "@/demo/fixtures";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import "./App.css";

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [data] = useState(() => ({
    items: demoItems,
    warehouses: demoWarehouses,
  }));
  
  const currentRoute = matchAppRoute(location.pathname);  
  const { title, description } = getPageMeta(currentRoute);
  useRouteFocus(location.pathname, title);

  return (
    <AppShell
      currentPath={location.pathname}
      onNavigate={navigate}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      <AppRoutes data={data} title={title} description={description}/>
      
    </AppShell>
  );
}

export default App;
