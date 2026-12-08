import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { roleLabels } from '../roles';
import { statuses } from '../components/ParcelCard';

export default function AdminPanel() {
  const { token, logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setOverview(null);
    setError('');
    api('/admin/overview', { token, signal: controller.signal })
      .then(setOverview)
      .catch((failure) => {
        if (failure.name === 'AbortError') return;
        if (failure.status === 401) logout();
        else setError(failure.message);
      });
    return () => controller.abort();
  }, [token, logout, refresh]);

  return (
    <main className="workspace">
      <header className="page-heading heading-with-action">
        <h1>Operations<span>.</span></h1>
        <button className="primary-button" onClick={() => setRefresh((value) => value + 1)}>Refresh data</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!overview && !error && <p className="notice" role="status">Loading operations…</p>}
      {overview && <div className="operations-grid">
        <section className="operations-panel">
          <h2>Parcels by status</h2>
          <dl>{statuses.map((status) => <div key={status}><dt>{status}</dt><dd>{overview.parcels[status] ?? 0}</dd></div>)}</dl>
        </section>
        <section className="operations-panel">
          <h2>Accounts by role</h2>
          <dl>{Object.entries(roleLabels).map(([role, label]) => <div key={role}><dt>{label}</dt><dd>{overview.accounts[role] ?? 0}</dd></div>)}</dl>
        </section>
        <section className="operations-panel">
          <h2>Hub network</h2>
          {overview.hubs.length ? <ul className="operations-list">
            {overview.hubs.map((hub) => <li key={hub._id}>
              <div><strong>{hub.name}</strong><p>{hub.city} · {hub.pincode}</p></div>
              <span className={`status-pill ${hub.isOperational ? 'green' : 'gray'}`}>{hub.isOperational ? 'Open' : 'Closed'}</span>
            </li>)}
          </ul> : <p>No hubs have been added.</p>}
        </section>
      </div>}
    </main>
  );
}
