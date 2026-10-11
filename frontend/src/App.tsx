import { useEffect, useState } from 'react';
import SidebarNav from './shared/ui/SidebarNav';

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
  );
}

export default App;
