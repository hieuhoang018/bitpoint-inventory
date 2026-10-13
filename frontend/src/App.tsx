import { useEffect, useState } from 'react';
import SidebarNav from './shared/ui/SidebarNav';
import { AppShell, PageHeader } from './shared/ui';

type HealthResponse = { status: string };

function App() {
  const [status, setStatus] = useState('checking...');
  const [activeSection, setActiveSection] = useState('/items');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('unreachable'));
  }, []);

  useEffect(() => {
    console.log(`App - active section: ${activeSection}`);
  }, [activeSection]);

  return (
    <main>
      <SidebarNav currentPath={activeSection} onNavigate={setActiveSection} />
      <h1>Inventory Management</h1>
      <p>Backend status: {status}</p>
    </main>
    <AppShell activeSection={null} links={[]} breadcrumbs={[{ label: 'Workspace' }]}>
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
