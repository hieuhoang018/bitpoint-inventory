import { useEffect, useState, type MouseEvent } from 'react';
import { useNavigation } from './app/useNavigation';
import { demoItems, demoWarehouses } from './demo/fixtures';
import { InventoryPage } from './features/inventory/InventoryPage';
import { WarehousesPage } from './features/warehouses/WarehousesPage';
import { AppShell, PageHeader } from './shared/ui';
import './app/app.css';

function App() {
  const { route, pathname, navigate } = useNavigation();
  const [data] = useState(() => ({ items: demoItems, warehouses: demoWarehouses }));
  const pageTitle = route.name === 'warehouses' ? 'Warehouses'
    : route.name === 'items' || route.name === 'root' ? 'All items'
    : route.name === 'invalid-id' ? 'Invalid link'
    : route.name === 'not-found' ? 'Page not found' : 'Page not available';

  useEffect(() => {
    document.title = `${pageTitle} — BitPoint Inventory`;
    document.querySelector<HTMLElement>('main h1')?.focus();
    window.scrollTo(0, 0);
  }, [pathname, pageTitle]);

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    navigate(event.currentTarget.href);
  }

  return (
    <AppShell
      currentPath={route.name === 'root' ? '/items' : pathname}
      onNavigate={navigate}
      breadcrumbs={[{ label: 'Workspace' }, { label: pageTitle }]}
    >
      <p className="demo-notice">Demo data — changes reset on reload</p>
      {route.name === 'items' || route.name === 'root' ? (
        <InventoryPage items={data.items} warehouses={data.warehouses} />
      ) : route.name === 'warehouses' ? (
        <WarehousesPage warehouses={data.warehouses} items={data.items} />
      ) : (
        <>
          <PageHeader titleId="fallback-heading" title={pageTitle} description={
            route.name === 'invalid-id'
              ? 'Item and warehouse links require an integer ID.'
              : route.name === 'not-found'
                ? 'This address does not match a page in the inventory workspace.'
                : 'This screen is not part of the current Sprint 1 demo.'
          } />
          <p className="app-fallback-links">
            <a href="/items" onClick={handleLinkClick}>All items</a>
            <a href="/warehouses" onClick={handleLinkClick}>Warehouses</a>
          </p>
        </>
      )}
    </AppShell>
  );
}

export default App;
