import { useLocation } from "react-router";
import { useDemoInventory } from "@/demo/useDemoInventory";
import { AppShell } from "@/shared/ui";
import { getPageMeta } from "./pageMeta";
import { useRouteFocus } from "./useRouteFocus";
import { AppRoutes } from "./routing/AppRoutes";
import { matchAppRoute } from "./routing/routes";
import "./App.css";

function App() {
  const location = useLocation();
  const data = useDemoInventory();
  
  const currentRoute = matchAppRoute(location.pathname);  
  const { title, description } = getPageMeta(currentRoute);
  useRouteFocus(location.pathname, title);

  return (
    <AppShell
      currentPath={location.pathname}
      breadcrumbs={[{ label: "Workspace" }, { label: title }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      <AppRoutes data={data} title={title} description={description}/>
      
    </AppShell>
  );
}

export default App;
