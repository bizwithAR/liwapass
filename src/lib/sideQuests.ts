import { getSupabase } from "@/lib/supabase";

export type SideQuest = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimatedMinutes: number;
  xpReward: number;
  requirementText: string;
  businessId: string;
  businessName: string;
};

export type ExplorerLevel = { level: number; title: string; xpRequired: number };
export type CollectibleDefinition = {
  id: string;
  name: string;
  description: string;
  category?: string;
  artKey: string;
  sortOrder: number;
};
export type QuestCompletion = { id: string; questId: string; checkInId: string; completedAt: string };
export type XpActivity = { id: string; questId: string; xpAmount: number; createdAt: string };
export type EarnedItem = { id: string; earnedAt: string };
export type QuestCheckIn = { id: string; businessId: string | null; locationId: string; checkedInAt: string };

export type SideQuestSnapshot = {
  quests: SideQuest[];
  levels: ExplorerLevel[];
  stamps: CollectibleDefinition[];
  badges: CollectibleDefinition[];
  completions: QuestCompletion[];
  xpActivity: XpActivity[];
  earnedStamps: EarnedItem[];
  earnedBadges: EarnedItem[];
  checkIns: QuestCheckIn[];
};

const emptySnapshot = (): SideQuestSnapshot => ({
  quests: [], levels: [], stamps: [], badges: [], completions: [], xpActivity: [], earnedStamps: [], earnedBadges: [], checkIns: [],
});

export async function loadSideQuestSnapshot(userId?: string): Promise<SideQuestSnapshot> {
  const sb = await getSupabase();
  const [questResult, levelResult, stampResult, badgeResult] = await Promise.all([
    sb.from("side_quests").select("id,title,description,category,difficulty,estimated_minutes,xp_reward,requirement_text,business_id")
      .eq("is_active", true).order("title").limit(100),
    sb.from("side_quest_levels").select("level,title,xp_required").order("level").limit(20),
    sb.from("side_quest_stamps").select("id,name,description,category,art_key,sort_order")
      .eq("is_active", true).order("sort_order").limit(50),
    sb.from("side_quest_badges").select("id,name,description,art_key,sort_order")
      .eq("is_active", true).order("sort_order").limit(50),
  ]);
  for (const result of [questResult, levelResult, stampResult, badgeResult]) {
    if (result.error) throw result.error;
  }

  const questRows = questResult.data ?? [];
  const businessIds = [...new Set(questRows.map((row) => String(row.business_id)))];
  const businessResult = businessIds.length
    ? await sb.from("public_businesses").select("id,name").in("id", businessIds).limit(100)
    : { data: [], error: null };
  if (businessResult.error) throw businessResult.error;
  const businessById = new Map((businessResult.data ?? []).map((row) => [String(row.id), row]));

  const quests: SideQuest[] = questRows.flatMap((row) => {
    const business = businessById.get(String(row.business_id));
    if (!business) return [];
    return [{
      id: String(row.id),
      title: String(row.title),
      description: String(row.description),
      category: String(row.category),
      difficulty: String(row.difficulty),
      estimatedMinutes: Number(row.estimated_minutes),
      xpReward: Number(row.xp_reward),
      requirementText: String(row.requirement_text),
      businessId: String(row.business_id),
      businessName: String(business.name),
    }];
  });

  const snapshot = emptySnapshot();
  snapshot.quests = quests;
  snapshot.levels = (levelResult.data ?? []).map((row) => ({ level: Number(row.level), title: String(row.title), xpRequired: Number(row.xp_required) }));
  snapshot.stamps = (stampResult.data ?? []).map((row) => ({
    id: String(row.id), name: String(row.name), description: String(row.description), category: String(row.category),
    artKey: String(row.art_key), sortOrder: Number(row.sort_order),
  }));
  snapshot.badges = (badgeResult.data ?? []).map((row) => ({
    id: String(row.id), name: String(row.name), description: String(row.description),
    artKey: String(row.art_key), sortOrder: Number(row.sort_order),
  }));

  if (!userId) return snapshot;
  const [completionResult, xpResult, earnedStampResult, earnedBadgeResult, checkInResult] = await Promise.all([
    sb.from("side_quest_completions").select("id,quest_id,check_in_id,completed_at").eq("user_id", userId)
      .order("completed_at", { ascending: false }).limit(200),
    sb.from("explorer_xp_transactions").select("id,quest_id,xp_amount,created_at").eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(200),
    sb.from("side_quest_earned_stamps").select("stamp_id,earned_at").eq("user_id", userId).limit(100),
    sb.from("side_quest_earned_badges").select("badge_id,earned_at").eq("user_id", userId).limit(100),
    // Read-only verification evidence. No wallet transaction or points data is queried here.
    sb.from("check_ins").select("id,business_id,location_id,checked_in_at").eq("user_id", userId)
      .order("checked_in_at", { ascending: false }).limit(200),
  ]);
  for (const result of [completionResult, xpResult, earnedStampResult, earnedBadgeResult, checkInResult]) {
    if (result.error) throw result.error;
  }
  snapshot.completions = (completionResult.data ?? []).map((row) => ({
    id: String(row.id), questId: String(row.quest_id), checkInId: String(row.check_in_id), completedAt: String(row.completed_at),
  }));
  snapshot.xpActivity = (xpResult.data ?? []).map((row) => ({
    id: String(row.id), questId: String(row.quest_id), xpAmount: Number(row.xp_amount), createdAt: String(row.created_at),
  }));
  snapshot.earnedStamps = (earnedStampResult.data ?? []).map((row) => ({ id: String(row.stamp_id), earnedAt: String(row.earned_at) }));
  snapshot.earnedBadges = (earnedBadgeResult.data ?? []).map((row) => ({ id: String(row.badge_id), earnedAt: String(row.earned_at) }));
  snapshot.checkIns = (checkInResult.data ?? []).map((row) => ({
    id: String(row.id), businessId: row.business_id ? String(row.business_id) : null,
    locationId: String(row.location_id ?? ""), checkedInAt: String(row.checked_in_at),
  }));
  return snapshot;
}

export async function completeSideQuest(questId: string, checkInId: string) {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc("complete_side_quest", { p_quest_id: questId, p_check_in_id: checkInId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.completion_id || typeof row.total_xp !== "number" || typeof row.explorer_level !== "number") {
    throw new Error("The server did not confirm this Side Quest completion.");
  }
  return {
    completionId: String(row.completion_id),
    xpAwarded: Number(row.xp_awarded ?? 0),
    totalXp: Number(row.total_xp),
    explorerLevel: Number(row.explorer_level),
  };
}
