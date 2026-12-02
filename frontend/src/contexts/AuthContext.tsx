import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "patient" | "therapist";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface StoredSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: {
    id: string;
    email: string;
    user_metadata: { name?: string; role?: string };
    app_metadata: { provider: string; providers: string[] };
    aud: string;
    role: string;
    created_at: string;
    updated_at: string;
  };
}

interface AuthContextType {
  user: AppUser | null;
  session: StoredSession | null;
  loading: boolean;
  signUp: (params: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
  }) => Promise<{ error: string | null; user?: AppUser | null }>;
  signIn: (email: string, password: string, expectedRole?: UserRole) => Promise<{ error: string | null; user?: AppUser | null }>;
  resetPassword: (email: string, password?: string) => Promise<{ error: string | null; message?: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_RETRY_DELAYS_MS = [0, 400, 900];
const SESSION_KEY = "swarVani_session";

export function getApiBase(): string {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  // Only use envUrl if it's explicitly set to an external remote server (not localhost)
  if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
    return envUrl.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

function saveSession(session: StoredSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  // Also patch the supabase client token so REST calls carry the auth header
  patchSupabaseToken(session.access_token);
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  patchSupabaseToken(null);
}

function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s: StoredSession = JSON.parse(raw);
    if (!s?.access_token || !s?.user?.id) return null;
    return s;
  } catch {
    return null;
  }
}

/** Patch the supabase-js internal auth header so REST queries work with our JWT */
function patchSupabaseToken(token: string | null) {
  try {
    const rawHost = typeof window !== "undefined" && window.location?.hostname ? window.location.hostname : "localhost";
    const base = getApiBase();
    const baseHost = (base && base.startsWith("http") ? new URL(base).hostname : rawHost).split(".")[0];
    const storageKey = `sb-${baseHost || "app"}-auth-token`;
    if (token) {
      // Build a minimal fake supabase session object so rest calls are authed
      const fakeSession = {
        access_token: token,
        token_type: "bearer",
        expires_in: 604800,
        refresh_token: token,
        user: { id: "patched", aud: "authenticated" },
      };
      localStorage.setItem(storageKey, JSON.stringify(fakeSession));
    } else {
      // Remove all possible supabase session keys
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && (k.includes("auth-token") || k.includes("supabase"))) {
          localStorage.removeItem(k);
        }
      }
    }
  } catch {
    // ignore – REST calls will still work via custom header injection below
  }
}

function sessionToAppUser(session: StoredSession): AppUser {
  const meta = session.user.user_metadata || {};
  return {
    id: session.user.id,
    name: (meta.name as string) || session.user.email?.split("@")[0] || "User",
    email: session.user.email || "",
    role: ((meta.role as UserRole) || "patient") as UserRole,
  };
}

/** Make an authenticated fetch to the Express backend */
async function authFetch(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<{ ok: boolean; status: number; data: any }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
    headers["apikey"] = token;
  }
  const apiBase = getApiBase();
  const url = `${apiBase}${path.startsWith("/") ? path : `/${path}`}`;
  let res: Response | undefined;
  let lastNetworkError: unknown;
  for (const delay of AUTH_RETRY_DELAYS_MS) {
    if (delay) await new Promise((resolve) => window.setTimeout(resolve, delay));
    try {
      res = await fetch(url, { ...options, headers });
      break;
    } catch (error) {
      lastNetworkError = error;
    }
  }

  if (!res) {
    console.error(`[authFetch] Network error attempting to reach ${url}:`, lastNetworkError);
    throw lastNetworkError || new Error("Authentication service is unavailable");
  }
  let data: any;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<StoredSession | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, restore session from localStorage
  useEffect(() => {
    const stored = loadSession();
    if (stored) {
      setSession(stored);
      setUser(sessionToAppUser(stored));
      patchSupabaseToken(stored.access_token);
    }
    setLoading(false);
  }, []);

  const signUp = useCallback(async ({ email, password, name, role }: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
  }) => {
    setLoading(true);
    try {
      const { ok, data } = await authFetch("/auth/v1/signup", {
        method: "POST",
        body: JSON.stringify({
          email: normalizeEmail(email),
          password,
          data: { name: name.trim() || email.split("@")[0], role },
          expected_role: role,
        }),
      });

      if (!ok || data?.error) {
        const msg = data?.error?.message || data?.message || "Signup failed. Please try again.";
        return { error: msg };
      }

      const stored: StoredSession = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
        user: data.user,
      };
      const appUser = sessionToAppUser(stored);
      if (appUser.role !== role) {
        return { error: "The account type returned by the server did not match the selected portal." };
      }
      saveSession(stored);
      setSession(stored);
      setUser(appUser);
      return { error: null, user: appUser };
    } catch {
      return { error: "ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲವು ಕ್ಷಣಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." };
    } finally {
      setLoading(false);
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string, expectedRole?: UserRole) => {
    setLoading(true);
    try {
      const { ok, data } = await authFetch("/auth/v1/token?grant_type=password", {
        method: "POST",
        body: JSON.stringify({
          email: normalizeEmail(email),
          password,
          ...(expectedRole ? { expected_role: expectedRole } : {}),
        }),
      });

      if (!ok || data?.error) {
        const msg = data?.error?.message || data?.message || "Login failed. Please check your credentials.";
        return { error: msg };
      }

      const stored: StoredSession = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
        user: data.user,
      };
      const appUser = sessionToAppUser(stored);
      if (expectedRole && appUser.role !== expectedRole) {
        return { error: "This account cannot sign in through the selected portal." };
      }
      saveSession(stored);
      setSession(stored);
      setUser(appUser);
      return { error: null, user: appUser };
    } catch {
      return { error: "ಲಾಗಿನ್ ಸೇವೆಗೆ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲವು ಕ್ಷಣಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." };
    } finally {
      setLoading(false);
    }
  }, []);

  const resetPassword = useCallback(async (email: string, password?: string) => {
    try {
      const { ok, data } = await authFetch("/auth/v1/recover", {
        method: "POST",
        body: JSON.stringify({ email: normalizeEmail(email), password }),
      });
      if (!ok || data?.error) {
        return { error: data?.error?.message || "Reset failed." };
      }
      return { error: null, message: data?.message };
    } catch {
      return { error: "ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲವು ಕ್ಷಣಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." };
    }
  }, []);

  const logout = useCallback(async () => {
    const token = session?.access_token;
    try {
      if (token) {
        await authFetch("/auth/v1/logout", { method: "POST" }, token);
      }
    } catch { /* ignore */ }
    clearSession();
    setUser(null);
    setSession(null);
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        signUp,
        signIn,
        resetPassword,
        logout,
        isAuthenticated: !!session,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
