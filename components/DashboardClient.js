'use client';

import { useState, useTransition } from 'react';
import IntegrationCard from './IntegrationCard';

const ORDER = ['attio', 'pylon', 'linear', 'asana'];

export default function DashboardClient({ initialStatuses }) {
  const [statuses, setStatuses] = useState(initialStatuses);
  const [isPending, startTransition] = useTransition();

  async function refresh() {
    const res = await fetch('/api/status', { cache: 'no-store' });
    const data = await res.json();
    startTransition(() => setStatuses(data));
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>GTM Dashboard</h1>
        <button onClick={refresh} disabled={isPending}>
          {isPending ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>
      <div className="card-grid">
        {ORDER.map((key) => (
          <IntegrationCard key={key} status={statuses[key]} />
        ))}
      </div>
    </main>
  );
}
