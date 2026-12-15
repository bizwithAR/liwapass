import { cloudEnabled, getSupabase } from "@/lib/supabase";

// Deliberately reuses the single cached Liwa Pass client, auth storage key, URL,
// and publishable key. The business portal must never create a second client.
export { cloudEnabled, getSupabase };

export async function uploadBusinessImage(file: File, userId: string, kind: "logo" | "cover" | "reward") {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 3 * 1024 * 1024) throw new Error("Images must be under 3 MB.");
  const sb = await getSupabase();
  const path = `${userId}/${kind}-${Date.now()}`;
  const { error } = await sb.storage.from("business-media").upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  return sb.storage.from("business-media").getPublicUrl(path).data.publicUrl;
}
