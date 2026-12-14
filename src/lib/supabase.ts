import type { SupabaseClient } from "@supabase/supabase-js";
import type { SiteConfig } from "@/config/types";

const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, "");
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();

/** Every app section must use this one currently configured Supabase project. */
const isPlaceholder = (v?: string) => !v || /YOUR-|PASTE-|example\.com/i.test(v);
export const cloudEnabled = Boolean(URL_ && KEY && /^https?:\/\//.test(URL_) && !isPlaceholder(URL_) && !isPlaceholder(KEY));
export const AUTH_STORAGE_KEY = "liwa:supabase-auth:current-project";

// The previous project used this storage key. Its refresh token cannot authenticate
// against the replacement project, and no old user sessions are migrated.
if (typeof window !== "undefined") {
  try { window.localStorage.removeItem("liwa:supabase-auth"); } catch { /* storage can be unavailable */ }
}

export const ASSET_BUCKET = "site-assets";

/* ------------------------------------------------------------------ */
/* Public read: a plain fetch, so visitors never download supabase-js. */
/* ------------------------------------------------------------------ */
export async function fetchRemoteConfig(): Promise<{ ok: boolean; config: SiteConfig | null }> {
  if (!cloudEnabled) return { ok: false, config: null };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    // Legacy anon keys are JWTs and go in both headers; new "sb_publishable_" keys go in apikey only.
    const headers: Record<string, string> = { apikey: KEY!, Accept: "application/json" };
    if (KEY!.startsWith("eyJ")) headers["Authorization"] = `Bearer ${KEY}`;
    const res = await fetch(`${URL_}/rest/v1/site_config?id=eq.main&select=config`, { headers, cache: "no-store", signal: ctrl.signal });
    if (!res.ok) return { ok: false, config: null };
    const rows = (await res.json()) as Array<{ config?: SiteConfig }>;
    return { ok: true, config: rows[0]?.config ?? null };
  } catch {
    return { ok: false, config: null };
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/* Admin only: supabase-js is loaded on demand (admin pages).          */
/* ------------------------------------------------------------------ */
let clientPromise: Promise<SupabaseClient> | null = null;
export function getSupabase(): Promise<SupabaseClient> {
  if (!cloudEnabled) return Promise.reject(new Error("Supabase is not configured."));
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(URL_!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH_STORAGE_KEY } }),
  );
  return clientPromise;
}

export async function saveRemoteConfig(config: SiteConfig): Promise<void> {
  const sb = await getSupabase();
  const { data: sess } = await sb.auth.getSession();
  if (!sess.session) throw new Error("You are signed out. Sign in again to save.");
  const { data, error } = await sb
    .from("site_config")
    .upsert({ id: "main", config, updated_at: new Date().toISOString() })
    .select("id");
  if (error) throw new Error(friendlyDbError(error.message));
  // An RLS-blocked write can succeed with zero rows, so confirm the row really came back.
  if (!data || data.length === 0) throw new Error("Saving was blocked. This account is not set up as an admin (run the last line of supabase/schema.sql).");
}

function friendlyDbError(msg: string) {
  if (/row-level security/i.test(msg)) return "Saving was blocked. This account is not set up as an admin (run the last line of supabase/schema.sql).";
  if (/relation .*site_config.* does not exist/i.test(msg) || /schema cache/i.test(msg)) return "The site_config table was not found. Run supabase/schema.sql in the Supabase SQL editor first.";
  return msg;
}

export async function uploadAsset(blob: Blob, name: string): Promise<string> {
  const sb = await getSupabase();
  const safe = name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "image";
  const path = `${new Date().getFullYear()}/${Math.random().toString(36).slice(2, 8)}-${safe}`;
  const { error } = await sb.storage.from(ASSET_BUCKET).upload(path, blob, { contentType: blob.type || "image/webp", cacheControl: "31536000", upsert: false });
  if (error) {
    if (/row-level security|not authorized|unauthorized/i.test(error.message)) throw new Error("Upload blocked. Sign in with the admin account.");
    if (/bucket not found/i.test(error.message)) throw new Error("The “site-assets” storage bucket was not found. Run supabase/schema.sql first.");
    throw new Error(error.message);
  }
  return sb.storage.from(ASSET_BUCKET).getPublicUrl(path).data.publicUrl;
}
