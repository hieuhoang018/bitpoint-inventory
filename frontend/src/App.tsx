import { useEffect, useState } from 'react';

type HealthResponse = { status: string };

function App() {
  const [status, setStatus] = useState('checking...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('unreachable'));
  }, []);

  return (
    <main>
      <h1>Inventory Management</h1>
      <p>Backend status: {status}</p>
    </main>
  );
}

export default App;
