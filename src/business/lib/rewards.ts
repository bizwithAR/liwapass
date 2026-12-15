import { cloudEnabled, getSupabase } from "@/business/lib/supabase";

export type PublicBusinessReward = {
  id: string;
  business_id: string;
  business_name: string;
  name: string;
  description: string;
  image_url: string | null;
  points_required: number;
  quantity_available: number;
  quantity_redeemed: number;
  valid_until: string | null;
  created_at: string;
};

export async function loadPublicBusinessRewards(): Promise<PublicBusinessReward[]> {
  if (!cloudEnabled) return [];
  const sb = await getSupabase();
  const { data, error } = await sb.from("business_public_rewards")
    .select("id,business_id,business_name,name,description,image_url,points_required,quantity_available,quantity_redeemed,valid_until,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as PublicBusinessReward[];
}
