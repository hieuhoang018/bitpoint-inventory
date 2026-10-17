import { useEffect, useState, type MouseEvent } from 'react';
import { useNavigation } from './app/useNavigation';
import { demoItems, demoWarehouses } from './demo/fixtures';
import { InventoryPage } from './features/inventory/InventoryPage';
import { WarehousesPage } from './features/warehouses/WarehousesPage';
import { AppShell, PageHeader } from './shared/ui';
<<<<<<< HEAD
import { createNavigation } from './app/navigation';
import { useNavigation } from './app/useNavigation';

type HealthResponse = { status: string };
=======
import './app/app.css';
>>>>>>> frontend-phase-0

const navigation = createNavigation();

function App() {
<<<<<<< HEAD
  const [status, setStatus] = useState('checking...');

  const state = useNavigation(navigation);
=======
  const { route, pathname, navigate } = useNavigation();
  const [data] = useState(() => ({ items: demoItems, warehouses: demoWarehouses }));
  const pageTitle = route.name === 'warehouses' ? 'Warehouses'
    : route.name === 'items' || route.name === 'root' ? 'All items'
    : route.name === 'invalid-id' ? 'Invalid link'
    : route.name === 'not-found' ? 'Page not found' : 'Page not available';
>>>>>>> frontend-phase-0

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

  const pathname = new URL(
    state.url,
    window.location.origin
  ).pathname;

  return (
    <AppShell
<<<<<<< HEAD
      currentPath={pathname}
      onNavigate={(path) => navigation.navigate(path)}
      breadcrumbs={[{ label: 'Workspace' }]}
    >
      <PageHeader
        titleId="workspace-heading"
        title="Inventory workspace"
        description={`Current route: ${state.route.name}`}
      />
      <section className="panel stack" aria-labelledby="connection-heading">
        <h2 id="connection-heading">Backend connection</h2>
        <p role="status">Backend status: {status}</p>
        <h3>Routing information</h3>
        <p>URL: {state.url}</p>
        <p>Route: {state.route.name}</p>
        <p>Search: {state.query.q || '(empty)'}</p>
        <p>View: {state.query.view}</p>
      </section>
=======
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
>>>>>>> frontend-phase-0
    </AppShell>
  );
}

export default App;
