import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useConfigStore } from "@/config/store";
import { AUTH_STORAGE_KEY, getSupabase } from "./supabase";
import { safeLocalGet } from "./utils";

type AuthValue = {
  authed: boolean;
  checking: boolean;
  email: string | null;
  mustChange: boolean;
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => void;
  changePassword: (current: string, next: string) => Promise<string | null>;
};

const Ctx = createContext<AuthValue | null>(null);

/** Supabase Auth uses an email; the admin UI accepts the corresponding plain username. */
export function toLoginEmail(input: string): string {
  const value = input.trim();
  if (value.includes("@")) return value;
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${slug}@example.com`;
}

const hasStoredCloudSession = () => safeLocalGet(AUTH_STORAGE_KEY) !== null;

function niceAuthError(message: string) {
  if (/invalid login credentials/i.test(message)) return "That username or password is not correct.";
  if (/email not confirmed/i.test(message)) return "This account's email isn't confirmed. In Supabase, open Authentication > Users and confirm it.";
  if (/rate limit|too many/i.test(message)) return "Too many attempts. Wait a minute and try again.";
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { mode } = useConfigStore();
  const [cloudEmail, setCloudEmail] = useState<string | null>(null);
  const [mustChange, setMustChange] = useState(false);
  const [checking, setChecking] = useState(() => mode === "cloud" && hasStoredCloudSession());

  useEffect(() => {
    if (mode !== "cloud") {
      setCloudEmail(null);
      setMustChange(false);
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
          if (!cancelled) {
            setCloudEmail(isAdmin === true ? (data.session.user.email ?? "admin") : null);
            setMustChange(isAdmin === true && data.session.user.user_metadata?.must_change_password === true);
          }
        }
        const { data: listener } = sb.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_OUT" && !cancelled) {
            setCloudEmail(null);
            setMustChange(false);
          }
          if ((event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") && session && !cancelled) {
            window.setTimeout(async () => {
              if (cancelled) return;
              try {
                const { data: isAdmin } = await sb.rpc("is_admin");
                if (!cancelled) {
                  setCloudEmail(isAdmin === true ? (session.user.email ?? "admin") : null);
                  setMustChange(isAdmin === true && session.user.user_metadata?.must_change_password === true);
                }
              } catch {
                if (!cancelled) {
                  setCloudEmail(null);
                  setMustChange(false);
                }
              }
            }, 0);
          }
        });
        unsubscribe = () => listener.subscription.unsubscribe();
      } catch {
        /* Stay signed out when offline or unconfigured. */
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [mode]);

  const login = useCallback(async (username: string, password: string) => {
    if (mode !== "cloud") return "Admin sign-in is disabled until Supabase is configured.";
    try {
      const sb = await getSupabase();
      const { data, error } = await sb.auth.signInWithPassword({ email: toLoginEmail(username), password });
      if (error || !data.session) return niceAuthError(error?.message ?? "Sign in failed.");
      const { data: isAdmin, error: rpcError } = await sb.rpc("is_admin");
      if (rpcError) {
        return /does not exist|schema cache|Could not find/i.test(rpcError.message)
          ? "The current Supabase database is not set up yet. Apply supabase/schema.sql in its SQL editor."
          : rpcError.message;
      }
      if (isAdmin !== true) return "This account is not authorized for the admin area.";
      setCloudEmail(data.session.user.email ?? username);
      setMustChange(data.session.user.user_metadata?.must_change_password === true);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Could not reach Supabase. Check your connection.";
    }
  }, [mode]);

  const logout = useCallback(() => {
    setCloudEmail(null);
    setMustChange(false);
    if (mode === "cloud") getSupabase().then((sb) => sb.auth.signOut()).catch(() => undefined);
  }, [mode]);

  const changePassword = useCallback(async (current: string, next: string) => {
    if (next.length < 8) return "Use at least 8 characters.";
    if (mode !== "cloud") return "Admin sign-in is disabled until Supabase is configured.";
    try {
      const sb = await getSupabase();
      const { data } = await sb.auth.getSession();
      const user = data.session?.user;
      if (!user?.email) return "You are signed out.";
      const check = await sb.auth.signInWithPassword({ email: user.email, password: current });
      if (check.error) return "Your current password is not correct.";
      const { error } = await sb.auth.updateUser({
        password: next,
        data: { ...user.user_metadata, must_change_password: false },
      });
      if (error) return error.message;
      setMustChange(false);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Could not change the password.";
    }
  }, [mode]);

  const value = useMemo<AuthValue>(() => ({
    authed: !!cloudEmail,
    checking,
    email: cloudEmail,
    mustChange,
    login,
    logout,
    changePassword,
  }), [cloudEmail, checking, mustChange, login, logout, changePassword]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
