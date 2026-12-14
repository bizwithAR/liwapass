import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useConfigStore } from "@/config/store";
import { AUTH_STORAGE_KEY, getSupabase } from "./supabase";
import { sha256 } from "./sha256";
import { safeLocalGet, safeLocalSet } from "./utils";

/* ---- local mode (no Supabase keys): a simple per-browser gate ---- */
const LOCAL_KEY = "liwa:admin-local";
const SESSION_KEY = "liwa:admin-session";
const DEFAULT_PASSWORD = "admin123";

type LocalAuth = { salt: string; hash: string; mustChange: boolean };
function readLocalAuth(): LocalAuth {
  const raw = safeLocalGet(LOCAL_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as LocalAuth;
    } catch {
      /* fall through */
    }
  }
  const salt = "liwa";
  return { salt, hash: sha256(salt + DEFAULT_PASSWORD), mustChange: true };
}
type LocalSession = { mustChange: boolean };
function readLocalSession(): LocalSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as LocalSession) : null;
  } catch {
    return null;
  }
}
function writeLocalSession(s: LocalSession | null) {
  try {
    if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

type AuthValue = {
  authed: boolean;
  checking: boolean;
  email: string | null;
  mustChange: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  changePassword: (current: string, next: string) => Promise<string | null>;
};

const Ctx = createContext<AuthValue | null>(null);

/**
 * Supabase signs in with an email. Admins can type a plain username ("admin liwa");
 * it is turned into a fixed login address (admin-liwa@example.com). A real email still works.
 * example.com is reserved for documentation, so no email is ever delivered to a stranger.
 */
export function toLoginEmail(input: string): string {
  const v = input.trim();
  if (v.includes("@")) return v;
  const slug = v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${slug}@example.com`;
}

const hasStoredCloudSession = () => safeLocalGet(AUTH_STORAGE_KEY) !== null;

function niceAuthError(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "That username or password is not correct.";
  if (/email not confirmed/i.test(msg)) return "This account's email isn't confirmed. In Supabase, open Authentication > Users and confirm it.";
  if (/rate limit|too many/i.test(msg)) return "Too many attempts. Wait a minute and try again.";
  return msg;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { mode } = useConfigStore();
  const [local, setLocal] = useState<LocalSession | null>(() => readLocalSession());
  const [cloudEmail, setCloudEmail] = useState<string | null>(null);
  // Only wait for Supabase if this browser has a stored shared-client session to restore.
  const [checking, setChecking] = useState(() => mode === "cloud" && hasStoredCloudSession());

  // Restore an existing admin session (cloud mode).
  useEffect(() => {
    if (mode !== "cloud") {
      setChecking(false);
      return;
    }
    let cancelled = false;
    let unsubscribe: () => void = () => {};
    (async () => {
      try {
        const sb = await getSupabase();
        const { data } = await sb.auth.getSession();
        if (data.session) {
          const { data: isAdmin } = await sb.rpc("is_admin");
          if (!cancelled) setCloudEmail(isAdmin === true ? (data.session.user.email ?? "admin") : null);
          // A valid visitor session shares this client; never sign it out just
          // because it is not authorized for the admin area.
        }
        const { data: listener } = sb.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_OUT" && !cancelled) setCloudEmail(null);
          if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED") && session && !cancelled) {
            window.setTimeout(async () => {
              if (cancelled) return;
              try {
                const { data: isAdmin } = await sb.rpc("is_admin");
                if (!cancelled) setCloudEmail(isAdmin === true ? (session.user.email ?? "admin") : null);
              } catch { if (!cancelled) setCloudEmail(null); }
            }, 0);
          }
        });
        unsubscribe = () => listener.subscription.unsubscribe();
      } catch {
        /* offline: stay signed out */
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [mode]);

  const login = useCallback(
    async (email: string, password: string) => {
      if (mode === "cloud") {
        try {
          const sb = await getSupabase();
          const { data, error } = await sb.auth.signInWithPassword({ email: toLoginEmail(email), password });
          if (error || !data.session) return niceAuthError(error?.message ?? "Sign in failed.");
          const { data: isAdmin, error: rpcError } = await sb.rpc("is_admin");
          if (rpcError) {
            return /does not exist|schema cache|Could not find/i.test(rpcError.message)
              ? "The current Supabase database is not set up yet. Apply supabase/schema.sql in its SQL editor."
              : rpcError.message;
          }
          if (isAdmin !== true) {
            return "This account is not authorized for the admin area.";
          }
          setCloudEmail(data.session.user.email ?? email);
          return null;
        } catch (err) {
          return err instanceof Error ? err.message : "Could not reach Supabase. Check your connection.";
        }
      }
      const l = readLocalAuth();
      if (sha256(l.salt + password) !== l.hash) return "That password is not correct.";
      const s: LocalSession = { mustChange: l.mustChange };
      writeLocalSession(s);
      setLocal(s);
      return null;
    },
    [mode],
  );

  const logout = useCallback(() => {
    if (mode === "cloud") {
      setCloudEmail(null);
      getSupabase().then((sb) => sb.auth.signOut()).catch(() => undefined);
    } else {
      writeLocalSession(null);
      setLocal(null);
    }
  }, [mode]);

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (next.length < 8) return "Use at least 8 characters.";
      try {
        if (mode === "cloud") {
          const sb = await getSupabase();
          const { data } = await sb.auth.getSession();
          const email = data.session?.user.email;
          if (!email) return "You are signed out.";
          const check = await sb.auth.signInWithPassword({ email, password: current });
          if (check.error) return "Your current password is not correct.";
          const { error } = await sb.auth.updateUser({ password: next });
          return error ? error.message : null;
        }
        const l = readLocalAuth();
        if (sha256(l.salt + current) !== l.hash) return "Your current password is not correct.";
        const salt = Math.random().toString(36).slice(2);
        safeLocalSet(LOCAL_KEY, JSON.stringify({ salt, hash: sha256(salt + next), mustChange: false }));
        const s: LocalSession = { mustChange: false };
        writeLocalSession(s);
        setLocal(s);
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : "Could not change the password.";
      }
    },
    [mode],
  );

  const value = useMemo<AuthValue>(
    () =>
      mode === "cloud"
        ? { authed: !!cloudEmail, checking, email: cloudEmail, mustChange: false, login, logout, changePassword }
        : { authed: !!local, checking: false, email: null, mustChange: !!local?.mustChange, login, logout, changePassword },
    [mode, cloudEmail, checking, local, login, logout, changePassword],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
