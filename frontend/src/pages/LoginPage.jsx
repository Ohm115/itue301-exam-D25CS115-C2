import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { roleHome, roleLabels } from '../roles';

const initial = { name: '', email: '', password: '', phone: '' };

export default function LoginPage() {
  const { customer, role, login } = useAuth();
  const navigate = useNavigate();
  const [register, setRegister] = useState(false);
  const [fields, setFields] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (register) await api('/auth/register', { method: 'POST', body: fields });
      const session = await api('/auth/login', {
        method: 'POST', body: { email: fields.email, password: fields.password },
      });
      login(session);
      navigate(roleHome[session.customer.role], { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-layout">
      <section className="login-cover" aria-labelledby="cover-heading">
        <div className="cover-title">
          <p className="eyebrow">SwiftParcel Courier</p>
          <h1 id="cover-heading">Send it.<br /><em>Track it.</em></h1>
        </div>
        <p className="cover-caption">From your local hub<br />to its destination.</p>
      </section>
      <section className="login-side">
        {customer ? (
          <div className="auth-form">
            <p className="eyebrow">{roleLabels[role]} account</p>
            <h2>Hi, {customer.name}.</h2>
            {role === 'agent' && <Link className="primary-button" to="/agent">Open agent panel</Link>}
            {role === 'customer' && <Link className="primary-button" to="/my-parcels">View my parcels</Link>}
            {role === 'admin' && <Link className="primary-button" to="/admin">Open admin dashboard</Link>}
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <div className="auth-intro">
              <p className="eyebrow">{register ? 'Customer registration' : 'SwiftParcel account'}</p>
              <h2>{register ? 'Create an account.' : <>Welcome<br />back.</>}</h2>
              <p className="auth-description">{register ? 'Create a customer account to book and track parcels.' : 'Sign in with your SwiftParcel account.'}</p>
            </div>
            {register && <label>Full name<input name="name" required autoComplete="name" value={fields.name} onChange={update} /></label>}
            <label>Email address<input name="email" type="email" placeholder="you@example.com" required autoComplete="email" value={fields.email} onChange={update} /></label>
            <label>Password<input name="password" type="password" placeholder="Enter your password" required minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} value={fields.password} onChange={update} /></label>
            {register && <label>Phone <small>(optional)</small><input name="phone" type="tel" autoComplete="tel" value={fields.phone} onChange={update} /></label>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<span aria-hidden="true">↗</span></button>
            <button className="text-button switch-auth" type="button" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>
              {register ? 'Already registered? Sign in' : 'New to SwiftParcel? Create an account'}
            </button>
            {!register && <p className="signin-roles">Customer <span>·</span> Delivery Agent <span>·</span> Admin</p>}
          </form>
        )}
      </section>
    </main>
  );
}
