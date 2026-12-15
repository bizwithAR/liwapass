import type { SiteConfig } from "@/config/types";
import type { CheckIn } from "@/lib/checkins";
import { getSupabase } from "@/business/lib/supabase";

type BusinessCheckinRow = { check_in_id: string; business_id: string; business_name: string; location_name: string; address: string; area: string; points_awarded: number | null; checked_in_at: string };

export async function loadBusinessCheckinNames(userId: string, config: SiteConfig): Promise<CheckIn[]> {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("get_my_business_checkins");
  if (error) throw error;
  void userId;
  return ((data ?? []) as BusinessCheckinRow[]).map((row): CheckIn => ({
      id: row.check_in_id,
      producerId: row.business_id,
      producerSlug: row.business_id,
      producerName: row.business_name,
      location: [row.address, row.area].filter(Boolean).join(", ") || row.location_name,
      checkedInAt: row.checked_in_at,
      points: row.points_awarded ?? 0,
    })).filter((item: CheckIn) => !config.producers.some((producer) => producer.id === item.producerId));
}
