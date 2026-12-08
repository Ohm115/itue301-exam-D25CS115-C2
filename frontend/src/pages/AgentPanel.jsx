import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const nextStatus = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const actionPending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    Promise.all([
      api('/parcels/queue', { token, signal: controller.signal }),
      api('/hubs', { signal: controller.signal }),
    ]).then(([{ parcels }, { hubs }]) => setData({ parcels, hubs })).catch((failure) => {
      if (failure.name === 'AbortError') return;
      if (failure.status === 401) logout();
      else setError(failure.message);
    });
    return () => controller.abort();
  }, [token, logout, refresh]);

  async function update(key, perform) {
    if (actionPending.current) return;
    actionPending.current = true;
    setBusy(key);
    setError('');
    setMessage('');
    try {
      await perform();
    } catch (failure) {
      if (failure.status === 401) logout();
      else setError(failure.message);
    } finally {
      actionPending.current = false;
      setBusy('');
    }
  }

  function advance(parcel) {
    const status = nextStatus[parcel.status];
    return update(parcel.trackingId, async () => {
      const { parcel: updated } = await api(`/parcels/${encodeURIComponent(parcel.trackingId)}/status`, {
        method: 'PATCH', token, body: { status },
      });
      setData((current) => ({
        ...current,
        parcels: current.parcels.flatMap((item) => {
          if (item.trackingId !== updated.trackingId) return [item];
          return nextStatus[updated.status] ? [{ ...item, status: updated.status }] : [];
        }),
      }));
      setMessage(`${updated.destinationCity} parcel moved to ${updated.status}.`);
    });
  }

  function toggleHub(item) {
    return update(item._id, async () => {
      const { hub } = await api(`/hubs/${item._id}`, { method: 'PATCH', token });
      setData((current) => ({
        ...current, hubs: current.hubs.map((existing) => existing._id === hub._id ? hub : existing),
      }));
      setMessage(`${hub.name} is now ${hub.isOperational ? 'open' : 'closed'}.`);
    });
  }

  const search = query.trim().toLowerCase();
  const visible = data?.parcels.filter((parcel) => (
    parcel.trackingId.toLowerCase().includes(search) || parcel.destinationCity.toLowerCase().includes(search)
  ));

  return (
    <main className="workspace">
      <header className="page-heading heading-with-action">
        <h1>Agent panel<span>.</span></h1>
        <button className="primary-button" disabled={!!busy} onClick={() => { setMessage(''); setRefresh((value) => value + 1); }}>Refresh data</button>
      </header>
      {message && <p className="booking-success operations-feedback" role="status">{message}</p>}
      {error && <p className="error operations-feedback" role="alert">{error}</p>}
      {!data && !error && <p className="notice" role="status">Loading agent tools…</p>}
      {data && <div className="operations-grid agent-grid">
        <section className="operations-panel">
          <h2>Parcel queue</h2>
          <p>Up to 50 recent bookings that still need delivery.</p>
          <label>Search by tracking ID or destination<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          {visible.length ? <ul className="operations-list">
            {visible.map((parcel) => <li key={parcel.trackingId}>
              <div>
                <strong>{parcel.destinationCity}</strong>
                <p className="tracking-id">{parcel.trackingId}</p>
                <p>{parcel.originHubId?.name || 'Origin unavailable'} · {parcel.status}</p>
              </div>
              <button className="secondary-button" disabled={!!busy} onClick={() => advance(parcel)}>
                {busy === parcel.trackingId ? 'Updating…' : `Mark ${nextStatus[parcel.status]}`}
              </button>
            </li>)}
          </ul> : <p>{search ? 'No parcels match your search.' : 'There are no active parcels.'}</p>}
        </section>
        <section className="operations-panel">
          <h2>Hub controls</h2>
          <ul className="operations-list">
            {data.hubs.map((hub) => <li key={hub._id}>
              <div><strong>{hub.name}</strong><p>{hub.city} · {hub.isOperational ? 'Open' : 'Closed'}</p></div>
              <button className="secondary-button" disabled={!!busy} onClick={() => toggleHub(hub)}>
                {busy === hub._id ? 'Updating…' : hub.isOperational ? 'Close hub' : 'Open hub'}
              </button>
            </li>)}
          </ul>
        </section>
      </div>}
    </main>
  );
}
