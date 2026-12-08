import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const storageKey = 'swiftparcel-session';
const signedOut = { customer: null, token: null, role: null };

function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(storageKey));
    return session?.token && session.customer ? session : signedOut;
  } catch {
    return signedOut;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const login = useCallback(({ customer, token }) => {
    const next = { customer, token, role: customer.role };
    setSession(next);
    sessionStorage.setItem(storageKey, JSON.stringify(next));
  }, []);

  const logout = useCallback(() => {
    setSession(signedOut);
    sessionStorage.removeItem(storageKey);
  }, []);

  const value = useMemo(() => ({ ...session, login, logout }), [session, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
