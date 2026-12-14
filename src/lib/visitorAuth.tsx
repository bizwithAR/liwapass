import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { cloudEnabled, getSupabase } from "./supabase";

export type VisitorProfile = {
  user_id: string;
  display_name: string;
  theme_id: string | null;
  preferences: Record<string, unknown>;
};

type VisitorAuthValue = {
  enabled: boolean;
  schemaReady: boolean;
  schemaError: string;
  checking: boolean;
  user: User | null;
  profile: VisitorProfile | null;
  profileError: string;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, displayName: string) => Promise<string>;
  signOut: () => Promise<void>;
  saveProfile: (displayName: string, themeId: string | null) => Promise<string | null>;
  reloadProfile: () => Promise<void>;
};

const Ctx = createContext<VisitorAuthValue | null>(null);

export function VisitorAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<VisitorProfile | null>(null);
  const [checking, setChecking] = useState(cloudEnabled);
  const [profileError, setProfileError] = useState("");
  const [schemaReady, setSchemaReady] = useState(false);
  const [schemaError, setSchemaError] = useState("");

  const loadProfile = useCallback(async (userId: string) => {
    if (!cloudEnabled) return;
    try {
      const sb = await getSupabase();
      const { data, error } = await sb.from("profiles")
        .select("user_id,display_name,theme_id,preferences")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Your profile is not available yet. Apply the current project's Supabase schema, then sign in again.");
      setProfile(data as VisitorProfile);
      setProfileError("");
    } catch (err) {
      setProfile(null);
      setProfileError(err instanceof Error ? err.message : "Could not load your profile.");
    }
  }, []);

  useEffect(() => {
    if (!cloudEnabled) {
      setChecking(false);
      return;
    }
    let active = true;
    let unsubscribe: () => void = () => {};
    void (async () => {
      try {
        const sb = await getSupabase();
        const { error: setupError } = await sb.from("site_config").select("id").eq("id", "main").limit(1);
        if (active) {
          setSchemaReady(!setupError);
          setSchemaError(setupError ? "Apply supabase/schema.sql to the currently configured project before creating an account." : "");
        }
        const { data, error } = await sb.auth.getSession();
        if (error) throw error;
        if (!active) return;
        const initialUser = data.session?.user ?? null;
        setUser(initialUser);
        if (initialUser) await loadProfile(initialUser.id);
        const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          const nextUser = session?.user ?? null;
          setUser(nextUser);
          if (!nextUser) {
            setProfile(null);
            setProfileError("");
          } else {
            // Defer Supabase queries until outside the auth callback.
            window.setTimeout(() => { if (active) void loadProfile(nextUser.id); }, 0);
          }
        });
        unsubscribe = () => listener.subscription.unsubscribe();
      } catch (err) {
        if (active) setProfileError(err instanceof Error ? err.message : "Could not restore your session.");
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!cloudEnabled) return "Supabase is not configured for this build.";
    try {
      const sb = await getSupabase();
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      return error ? error.message : null;
    } catch (err) {
      return err instanceof Error ? err.message : "Could not sign in.";
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    if (!cloudEnabled) return "Supabase is not configured for this build.";
    if (!schemaReady) return "Apply supabase/schema.sql to the currently configured project before creating an account.";
    if (password.length < 8) return "Use a password with at least 8 characters.";
    if (!displayName.trim()) return "Enter a display name.";
    try {
      const sb = await getSupabase();
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: displayName.trim().slice(0, 40) } },
      });
      if (error) return error.message;
      if (data.session?.user) {
        setUser(data.session.user);
        await loadProfile(data.session.user.id);
        return "Account created and signed in.";
      }
      return "Account created. Check your email to confirm it, then sign in.";
    } catch (err) {
      return err instanceof Error ? err.message : "Could not create your account.";
    }
  }, [loadProfile, schemaReady]);

  const signOut = useCallback(async () => {
    if (!cloudEnabled) return;
    const sb = await getSupabase();
    const { error } = await sb.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
  }, []);

  const saveProfile = useCallback(async (displayName: string, themeId: string | null) => {
    if (!user) return "Sign in to save your profile.";
    try {
      const sb = await getSupabase();
      const { data, error } = await sb.from("profiles").upsert({
        user_id: user.id,
        display_name: displayName.trim().slice(0, 40),
        theme_id: themeId,
        preferences: profile?.preferences ?? {},
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" }).select("user_id,display_name,theme_id,preferences").single();
      if (error) throw error;
      setProfile(data as VisitorProfile);
      setProfileError("");
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Could not save your profile.";
    }
  }, [profile?.preferences, user]);

  const reloadProfile = useCallback(async () => {
    if (user) await loadProfile(user.id);
  }, [loadProfile, user]);

  const value = useMemo<VisitorAuthValue>(() => ({
    enabled: cloudEnabled, schemaReady, schemaError, checking, user, profile, profileError,
    signIn, signUp, signOut, saveProfile, reloadProfile,
  }), [schemaReady, schemaError, checking, user, profile, profileError, signIn, signUp, signOut, saveProfile, reloadProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useVisitorAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useVisitorAuth must be used inside <VisitorAuthProvider>");
  return ctx;
}
