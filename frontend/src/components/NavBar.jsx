import React from 'react';
import { Link, useMatch, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { roleLabels } from '../roles';

function PageLink({ to, children }) {
  const active = useMatch({ path: to, end: true });
  return <Link to={to} aria-current={active ? 'page' : undefined}>{children}</Link>;
}

export default function NavBar() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="site-header">
      <Link className="wordmark" to="/"><span aria-hidden="true">↗</span> SwiftParcel</Link>
      <nav aria-label="Main navigation">
        {role === 'customer' && <>
          <PageLink to="/book">Book a parcel</PageLink>
          <PageLink to="/my-parcels">My parcels</PageLink>
        </>}
        {role === 'agent' && <PageLink to="/agent">Agent panel</PageLink>}
        {role === 'admin' && <PageLink to="/admin">Admin dashboard</PageLink>}
        {token && <span className="account-role">{roleLabels[role]}</span>}
        {token && <button className="text-button" onClick={signOut}>Sign out</button>}
        {!token && <span className="header-label">Courier booking &amp; tracking</span>}
      </nav>
    </header>
  );
}
