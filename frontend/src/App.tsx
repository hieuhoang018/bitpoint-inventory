import { useEffect, useState } from 'react';
import { AppShell, PageHeader } from './shared/ui';
import { createNavigation } from './app/navigation';
import { useNavigation } from './app/useNavigation';

type HealthResponse = { status: string };

const navigation = createNavigation();

function App() {
  const [status, setStatus] = useState('checking...');

  const state = useNavigation(navigation);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('unreachable'));
  }, []);

  const pathname = new URL(
    state.url,
    window.location.origin
  ).pathname;

  return (
    <AppShell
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
    </AppShell>
  );
}

export default App;
