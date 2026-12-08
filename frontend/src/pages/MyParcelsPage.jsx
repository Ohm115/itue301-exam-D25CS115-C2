import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import ParcelCard, { statuses } from '../components/ParcelCard';

export default function MyParcelsPage() {
  const { role, token, logout } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [filter, setFilter] = useState('all');
  const cancelling = useRef(new Set());

  useEffect(() => {
    if (role !== 'customer') return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api('/parcels/my', { token, signal: controller.signal })
      .then(({ parcels: data }) => setParcels(data))
      .catch((failure) => {
        if (failure.name === 'AbortError') return;
        if (failure.status === 401) logout();
        else setError('Unable to load your parcels. Please try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [role, token, logout]);

  async function cancel(trackingId) {
    if (cancelling.current.has(trackingId)) return;
    cancelling.current.add(trackingId);
    setActionError('');
    try {
      const { parcel } = await api(`/parcels/${encodeURIComponent(trackingId)}/cancel`, { method: 'PATCH', token });
      setParcels((current) => current.map((item) => item.trackingId === trackingId ? parcel : item));
    } catch (failure) {
      if (failure.status === 401) logout();
      else setActionError(failure.message);
    } finally {
      cancelling.current.delete(trackingId);
    }
  }

  const visible = filter === 'all' ? parcels : parcels.filter((parcel) => parcel.status === filter);

  return (
    <main className="workspace">
      <header className="page-heading heading-with-action">
        <h1>My parcels<span>.</span></h1>
        {role === 'customer' && <Link className="primary-button" to="/book">Book a parcel</Link>}
      </header>
      {role !== 'customer' ? <p className="notice">Parcel history is available to customer accounts.</p> : <>
        <div className="parcel-toolbar">
          <label className="filter-label">Filter by status<select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select></label>
        </div>
        {loading && <p className="notice" role="status">Loading your parcels…</p>}
        {error && <p className="error" role="alert">{error}</p>}
        {actionError && <p className="error" role="alert">{actionError}</p>}
        {!loading && !error && (visible.length ? (
          <div className="parcel-grid">{visible.map((parcel) => <ParcelCard key={parcel.trackingId} {...parcel} onCancel={cancel} />)}</div>
        ) : <p className="notice">{filter === 'all' ? 'You haven’t booked any parcels yet.' : 'No parcels match this status.'}</p>)}
      </>}
    </main>
  );
}
