import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler, tokenStore } from '../api/client';
import * as endpoints from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStore.get());
  const [user, setUser] = useState(null);
  // While a saved token is being checked we don't yet know whether the user is signed in.
  const [checking, setChecking] = useState(() => Boolean(tokenStore.get()));

  const signOut = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  useEffect(() => {
    if (!token || user) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    endpoints.getMe()
      .then((res) => !cancelled && setUser(res.user))
      .catch(() => !cancelled && signOut())
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, [token, user, signOut]);

  const startSession = useCallback((res) => {
    tokenStore.set(res.token);
    setUser(res.user);
    setToken(res.token);
  }, []);

  const signIn = useCallback(async (email, password) => startSession(await endpoints.login({ email, password })), [startSession]);
  const signUp = useCallback(
    async (userName, email, password) => startSession(await endpoints.register({ userName, email, password })),
    [startSession],
  );

  const value = useMemo(
    () => ({ token, user, checking, signIn, signUp, signOut }),
    [token, user, checking, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
