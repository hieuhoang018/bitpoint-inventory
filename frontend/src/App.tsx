import { useEffect, useState } from 'react';
import { AppShell, PageHeader } from './shared/ui';

type HealthResponse = { status: string };

function App() {
  const [status, setStatus] = useState('checking...');
  const [currentPath, setCurrentPath] = useState('/items');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('unreachable'));
  }, []);

  return (
    <AppShell
      currentPath={currentPath}
      onNavigate={setCurrentPath}
      breadcrumbs={[{ label: 'Workspace' }]}
    >
      <PageHeader
        titleId="workspace-heading"
        title="Inventory workspace"
        description="Inventory browsing is not available yet. You can check the service connection below."
      />
      <section className="panel stack" aria-labelledby="connection-heading">
        <h2 id="connection-heading">Backend connection</h2>
        <p role="status">Backend status: {status}</p>
      </section>
    </AppShell>
  );
}

export default App;
