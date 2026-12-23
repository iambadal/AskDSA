import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { fetchApi } from "../lib/api.js";
import { authMessageSchema, authSessionSchema } from "../lib/authSchema.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchApi("/api/v1/auth/session", authSessionSchema, { signal: controller.signal })
      .then((session) => setUser(session.user))
      .catch((error) => {
        if (error.name !== "AbortError") setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  async function login(credentials) {
    const session = await fetchApi("/api/v1/auth/login", authSessionSchema, {
      method: "POST",
      body: credentials,
    });
    setUser(session.user);
    return session.user;
  }

  async function logout() {
    await fetchApi("/api/v1/auth/logout", authMessageSchema, { method: "POST" });
    setUser(null);
  }

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
