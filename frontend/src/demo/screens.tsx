import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { InventoryPage } from '../features/inventory/InventoryPage';
import { WarehousesPage } from '../features/warehouses/WarehousesPage';
import { AppShell } from '../shared/ui';
import { demoItems, demoWarehouses } from './fixtures';
import '../index.css';

function ScreenPreview() {
  const [page, setPage] = useState('/items');

  return (
    <AppShell
      currentPath={page}
      onNavigate={(href) => {
        if (href === '/items' || href === '/warehouses') setPage(href);
      }}
      breadcrumbs={[{ label: 'Screen preview' }, { label: page === '/items' ? 'All items' : 'Warehouses' }]}
    >
      <p className="text-muted" style={{ marginBlockEnd: 'var(--space-4)' }}>
        Demo data — changes reset on reload
      </p>
      {page === '/items' ? (
        <InventoryPage items={demoItems} warehouses={demoWarehouses} />
      ) : (
        <WarehousesPage warehouses={demoWarehouses} items={demoItems} />
      )}
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><ScreenPreview /></StrictMode>,
);
