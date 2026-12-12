import type { Producer, SiteConfig } from "@/config/types";
import { safeLocalGet, safeLocalSet } from "./utils";

const KEY = "liwa:checkins";
const PREFIX = "LIWAPASS";
const LEGACY_PREFIX = "LIWA-PASS-DEMO";

export type CheckIn = {
  id: string;
  producerId: string;
  producerSlug: string;
  producerName: string;
  location: string;
  checkedInAt: string;
  points: number;
};

export const qrPayloadFor = (producer: Pick<Producer, "id">) => `${PREFIX}:${producer.id}:V1`;

export function findProducerByPayload(payload: string, producers: Producer[]): Producer | null {
  const parts = payload.trim().split(":");
  if (parts.length < 3 || (parts[0] !== PREFIX && parts[0] !== LEGACY_PREFIX)) return null;
  const key = parts.slice(1, -1).join(":");
  return producers.find((p) => p.published && (p.id === key || p.slug === key)) ?? null;
}

export function readCheckIns(): CheckIn[] {
  const raw = safeLocalGet(KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CheckIn[]).filter((c) => c && typeof c.id === "string" && typeof c.points === "number") : [];
  } catch {
    return [];
  }
}

export const clearCheckIns = () => safeLocalSet(KEY, "[]");

export const pointsTotal = (checkIns: CheckIn[], config: SiteConfig) =>
  config.points.startingPoints + checkIns.reduce((sum, c) => sum + c.points, 0);

export function recentCheckIn(checkIns: CheckIn[], producerId: string, windowDays: number, now = Date.now()) {
  const windowMs = windowDays * 86_400_000;
  return checkIns.find((c) => c.producerId === producerId && now - new Date(c.checkedInAt).getTime() < windowMs);
}

export function awardCheckIn(producer: Producer, config: SiteConfig) {
  const existing = readCheckIns();
  const duplicate = recentCheckIn(existing, producer.id, config.points.windowDays);
  if (duplicate) return { ok: false as const, reason: "duplicate" as const };
  const now = new Date();
  const checkIn: CheckIn = {
    id: `ci-${producer.id}-${now.getTime()}`,
    producerId: producer.id,
    producerSlug: producer.slug,
    producerName: producer.name,
    location: producer.location,
    checkedInAt: now.toISOString(),
    points: config.points.checkInPoints,
  };
  const updated = [checkIn, ...existing];
  safeLocalSet(KEY, JSON.stringify(updated));
  return { ok: true as const, checkIn, total: pointsTotal(updated, config) };
}
