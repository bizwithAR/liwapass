import { getSupabase } from "@/business/lib/supabase";

export type BusinessCheckinDetails = {
  business_name: string;
  location_name: string;
  address: string;
  area: string;
  points_awarded: number | null;
};

export async function loadBusinessCheckinDetails(token: string): Promise<BusinessCheckinDetails> {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("get_business_checkin_details", { p_token: token });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.business_name) throw new Error("This business check-in code is not active.");
  return row as BusinessCheckinDetails;
}

export async function recordBusinessCheckin(token: string) {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("record_business_checkin", { p_token: token });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.check_in_id || typeof row.points_awarded !== "number") {
    throw new Error("The server did not confirm this check-in.");
  }
  return { id: row.check_in_id as string, points: row.points_awarded as number, checkedInAt: row.checked_in_at as string };
}
