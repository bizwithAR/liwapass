import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The partner portal shares the ONE Supabase client the rest of Liwa Pass uses
 * (same project, same session storage key, same env vars). BusinessApp loads it
 * once and hands it over here before any portal page renders, so the portal pages
 * can keep their simple `import { supabase }` style.
 */
let client: SupabaseClient | null = null;
export const setBusinessClient = (c: SupabaseClient) => { client = c; };

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!client) throw new Error("The Supabase client is not ready yet.");
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(client) : value;
  },
});

export async function upload(file: File, uid: string, kind: string): Promise<string> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 3 * 1024 * 1024) throw new Error("Images must be under 3 MB.");
  const path = `${uid}/${kind}-${Date.now()}`;
  const { error } = await supabase.storage.from("business-media").upload(path, file);
  if (error) throw error;
  return supabase.storage.from("business-media").getPublicUrl(path).data.publicUrl;
}
