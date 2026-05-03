"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { clearAuth, loadAuth, saveAuth } from "@/lib/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = loadAuth();
    setToken(stored?.token || null);
    setUser(stored?.user || null);
    setLoading(false);
  }, []);

  const setSession = useCallback((session) => {
    const nextToken = session?.token || null;
    const nextUser = session?.user || null;
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) saveAuth({ token: nextToken, user: nextUser });
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });
      setSession(data);
      return data;
    },
    [setSession]
  );

  const signup = useCallback(
    async ({ name, email, password, role }) => {
      const data = await apiRequest("/api/auth/signup", {
        method: "POST",
        body: { name, email, password, role },
      });
      setSession(data);
      return data;
    },
    [setSession]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token),
      login,
      signup,
      logout,
      ApiError,
    }),
    [token, user, loading, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
