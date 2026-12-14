import type { SiteConfig } from "@/config/types";
import type { CheckIn } from "./checkins";
import { getSupabase } from "./supabase";

export type PointsActivity = {
  id: string;
  points: number;
  reason: "check_in" | "reward_redemption";
  createdAt: string;
  description: string;
};
export type PassData = { checkIns: CheckIn[]; transactions: PointsActivity[]; total: number };

export async function loadPassData(userId: string, config: SiteConfig): Promise<PassData> {
  const sb = await getSupabase();
  const [checkInResult, transactionResult, redemptionResult] = await Promise.all([
    sb.from("check_ins").select("id,location_id,checked_in_at").eq("user_id", userId)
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
  const checkInById = new Map(checkInRows.map((row) => [row.id, row]));
  const checkInPoints = new Map<string, number>();
  const redemptionNames = new Map((redemptionResult.data ?? []).map((row) => {
    const reward = config.rewards.find((item) => item.id === row.reward_id);
    return [row.id, reward ? `Reward · ${reward.title}` : "Reward redemption"] as const;
  }));
  const transactions = (transactionResult.data ?? []).map((row) => {
    let description: string;
    if (row.reason === "check_in") {
      if (row.check_in_id) checkInPoints.set(row.check_in_id, row.points);
      const checkIn = row.check_in_id ? checkInById.get(row.check_in_id) : undefined;
      const producer = checkIn ? locations.get(checkIn.location_id) : undefined;
      description = producer ? `Check-in · ${producer.name}` : "Check-in";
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
    const producer = locations.get(row.location_id);
    if (!producer) return [];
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
