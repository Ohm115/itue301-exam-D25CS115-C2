import React from 'react';

export const statuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const statusColors = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'gray',
};

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return (
    <article className="parcel-card">
      <div className="parcel-top">
        <span className={`status-pill ${statusColors[status] || 'gray'}`}>{status}</span>
        {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      </div>
      <h2>{destinationCity}</h2>
      <p className="tracking-id">{trackingId}</p>
      <dl className="parcel-details">
        <div><dt>Weight</dt><dd>{weightKg} kg</dd></div>
        <div><dt>Service</dt><dd>{serviceType}</dd></div>
        <div><dt>Charge</dt><dd>₹{charge}</dd></div>
      </dl>
      {status === 'booked' && (
        <button className="cancel-button" type="button" onClick={() => onCancel(trackingId)}>Cancel</button>
      )}
    </article>
  );
}
