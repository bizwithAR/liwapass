import type { Reward, SiteConfig } from "@/config/types";
import type { CheckIn } from "./checkins";
import { JUDGE_DEMO_LOCATION, JUDGE_DEMO_LOCATION_ID, JUDGE_DEMO_PRODUCER_NAME } from "./demoCheckIn";
import { getSupabase } from "./supabase";

export type PointsActivity = {
  id: string;
  points: number;
  reason: "check_in" | "reward_redemption" | "demo_award";
  createdAt: string;
  description: string;
};
export type PassData = { checkIns: CheckIn[]; transactions: PointsActivity[]; total: number };

export async function loadPassData(userId: string, config: SiteConfig): Promise<PassData> {
  const sb = await getSupabase();
  const [checkInResult, transactionResult, redemptionResult] = await Promise.all([
    sb.from("check_ins").select("id,location_id,checked_in_at,business_id").eq("user_id", userId)
      .order("checked_in_at", { ascending: false }).limit(100),
    sb.from("points_transactions").select("id,points,reason,check_in_id,redemption_id,created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(200),
    sb.from("reward_redemptions").select("id,reward_id").eq("user_id", userId).limit(200),
  ]);
  if (checkInResult.error) throw checkInResult.error;
  if (transactionResult.error) throw transactionResult.error;
  if (redemptionResult.error) throw redemptionResult.error;

  const locations = new Map(config.producers.map((producer) => [producer.id, producer]));
  const checkInRows = checkInResult.data ?? [];
  // Older partner check-ins store a location UUID; newer rows may use biz:<business id>.
  const partnerIdFor = (row: (typeof checkInRows)[number]) => row.business_id
    ? String(row.business_id)
    : String(row.location_id).startsWith("biz:") ? String(row.location_id).slice(4) : "";
  const partnerIds = [...new Set(checkInRows.map(partnerIdFor).filter(Boolean))];
  const partners = new Map<string, { name: string; location: string }>();
  if (partnerIds.length) {
    const { data: bizRows } = await sb.from("public_businesses").select("id,name,area,emirate").in("id", partnerIds);
    (bizRows ?? []).forEach((b) => partners.set(b.id as string, { name: b.name as string, location: [b.area, b.emirate].filter(Boolean).join(", ") }));
  }
  const checkInById = new Map(checkInRows.map((row) => [row.id, row]));
  const checkInPoints = new Map<string, number>();
  const redemptionNames = new Map((redemptionResult.data ?? []).map((row) => {
    const reward = config.rewards.find((item) => item.id === row.reward_id);
    return [row.id, reward ? `Reward · ${reward.title}` : "Partner reward redemption"] as const;
  }));
  const transactions = (transactionResult.data ?? []).map((row) => {
    let description: string;
    if (row.reason === "check_in" || row.reason === "demo_award") {
      if (row.check_in_id) checkInPoints.set(row.check_in_id, row.points);
      const checkIn = row.check_in_id ? checkInById.get(row.check_in_id) : undefined;
      const producer = checkIn ? locations.get(checkIn.location_id) : undefined;
      const partner = checkIn ? partners.get(partnerIdFor(checkIn)) : undefined;
      description = row.reason === "demo_award"
        ? `Demo check-in · ${JUDGE_DEMO_PRODUCER_NAME}`
        : producer ? `Check-in · ${producer.name}` : partner ? `Check-in · ${partner.name}` : "Check-in";
    } else {
      description = row.redemption_id ? redemptionNames.get(row.redemption_id) ?? "Reward redemption" : "Reward redemption";
    }
    return {
      id: row.id,
      points: row.points,
      reason: row.reason as PointsActivity["reason"],
      createdAt: row.created_at,
      description,
    };
  });
  const checkIns = checkInRows.flatMap((row) => {
    if (row.location_id === JUDGE_DEMO_LOCATION_ID) {
      return [{
        id: row.id,
        producerId: JUDGE_DEMO_LOCATION_ID,
        producerSlug: "",
        producerName: JUDGE_DEMO_PRODUCER_NAME,
        location: JUDGE_DEMO_LOCATION,
        checkedInAt: row.checked_in_at,
        points: checkInPoints.get(row.id) ?? 0,
        isDemo: true,
      } satisfies CheckIn];
    }
    const producer = locations.get(row.location_id);
    if (!producer) {
      const businessId = partnerIdFor(row);
      const partner = businessId ? partners.get(businessId) : undefined;
      if (!partner) return [];
      return [{
        id: row.id,
        producerId: `biz:${businessId}`,
        producerSlug: "",
        producerName: partner.name,
        location: partner.location,
        checkedInAt: row.checked_in_at,
        points: checkInPoints.get(row.id) ?? 0,
      } satisfies CheckIn];
    }
    return [{
      id: row.id,
      producerId: producer.id,
      producerSlug: producer.slug,
      producerName: producer.name,
      location: producer.location,
      checkedInAt: row.checked_in_at,
      points: checkInPoints.get(row.id) ?? 0,
    } satisfies CheckIn];
  });
  return { checkIns, transactions, total: transactions.reduce((sum, item) => sum + item.points, 0) };
}

export async function recordSecureCheckIn(locationId: string) {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("record_check_in", { p_location_id: locationId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.check_in_id || typeof row.points_awarded !== "number") throw new Error("The check-in was not confirmed by the server.");
  return { id: row.check_in_id as string, points: row.points_awarded as number, checkedInAt: row.checked_in_at as string };
}

export async function redeemSecureReward(rewardId: string) {
  const sb = await getSupabase();
  let requestId: string;
  if (typeof crypto.randomUUID === "function") {
    requestId = crypto.randomUUID();
  } else {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    requestId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  const { data, error } = await sb.rpc("redeem_reward", { p_reward_id: rewardId, p_request_id: requestId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.redemption_id || typeof row.points_spent !== "number") throw new Error("The redemption was not confirmed by the server.");
  return { id: row.redemption_id as string, points: row.points_spent as number, status: row.redemption_status as string };
}

/* ---------------- Partner businesses (managed in the /business portal) ---------------- */

export async function lookupBusinessByToken(token: string) {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("lookup_business_by_token", { p_token: token });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.business_id) return null;
  return { id: row.business_id as string, name: row.name as string, location: [row.area, row.emirate].filter(Boolean).join(", ") };
}

export async function recordBusinessCheckIn(token: string) {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("record_business_check_in", { p_token: token });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.check_in_id || typeof row.points_awarded !== "number") throw new Error("The check-in was not confirmed by the server.");
  return { id: row.check_in_id as string, points: row.points_awarded as number, checkedInAt: row.checked_in_at as string };
}

/** Active partner rewards, shaped like the site's own rewards so the Pass page can list them together. */
export async function loadPartnerRewards(): Promise<Reward[]> {
  const sb = await getSupabase();
  const { data, error } = await sb.from("public_business_rewards").select("id,name,description,points_required,business_name").order("points_required");
  if (error) return [];
  return (data ?? []).map((r) => ({
    id: r.id as string,
    title: `${r.name as string} · ${r.business_name as string}`,
    description: (r.description as string | null) ?? "",
    points: r.points_required as number,
  }));
}
