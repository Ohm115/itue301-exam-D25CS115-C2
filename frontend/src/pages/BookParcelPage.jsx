import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const initial = { originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' };

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const [fields, setFields] = useState(initial);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hubError, setHubError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [trackingId, setTrackingId] = useState('');
  const weight = Number(fields.weightKg);
  const estimate = weight >= 0.1 && weight <= 30
    ? Math.round((50 + 20 * weight) * (fields.serviceType === 'express' ? 1.5 : 1))
    : null;

  useEffect(() => {
    const controller = new AbortController();
    api('/hubs', { signal: controller.signal })
      .then(({ hubs: data }) => setHubs(data))
      .catch((failure) => {
        if (failure.name !== 'AbortError') setHubError('Unable to load origin hubs. Refresh to retry.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  function update(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setTrackingId('');
    try {
      const result = await api('/parcels', { method: 'POST', token, body: { ...fields, weightKg: weight } });
      setTrackingId(result.trackingId);
      setFields(initial);
    } catch (failure) {
      if (failure.status === 401) logout();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="workspace">
      <header className="page-heading"><h1>Book a parcel<span>.</span></h1></header>
      <div className="booking-layout">
        <form className="booking-form" onSubmit={submit}>
          <label>Origin hub
            <select name="originHubId" required value={fields.originHubId} onChange={update} disabled={loading || !!hubError}>
              <option value="">{loading ? 'Loading hubs…' : 'Select a hub'}</option>
              {hubs.map((hub) => <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>{hub.name} · {hub.city}{!hub.isOperational ? ' (closed)' : ''}</option>)}
            </select>
          </label>
          {hubError && <p className="error" role="alert">{hubError}</p>}
          <label>Destination city<input name="destinationCity" required value={fields.destinationCity} onChange={update} /></label>
          <div className="form-row">
            <label>Weight (kg)<input name="weightKg" type="number" min="0.1" max="30" step="any" required value={fields.weightKg} onChange={update} /></label>
            <label>Service type<select name="serviceType" value={fields.serviceType} onChange={update}>
              <option value="standard">Standard</option><option value="express">Express</option>
            </select></label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary-button" disabled={busy || loading || !fields.originHubId}>{busy ? 'Booking…' : 'Book parcel'}</button>
          {trackingId && <div className="booking-success" role="status">
            <strong>Parcel booked</strong><span className="tracking-id">{trackingId}</span><Link to="/my-parcels">View my parcels</Link>
          </div>}
        </form>
        <aside className="charge-panel" aria-label="Estimated charge">
          <p className="eyebrow">Estimated charge</p>
          <output aria-live="polite">{estimate === null ? '—' : `₹${estimate}`}</output>
          <p>₹50 base fare + ₹20 per kg.<br />Express is 1.5× the standard fare.</p>
        </aside>
      </div>
    </main>
  );
}
