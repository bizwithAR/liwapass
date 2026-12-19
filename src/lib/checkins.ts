import type { Producer } from "@/config/types";

const PREFIX = "LIWAPASS";

export type CheckIn = {
  id: string;
  producerId: string;
  producerSlug: string;
  producerName: string;
  location: string;
  checkedInAt: string;
  points: number;
  isDemo?: boolean;
};

export const qrPayloadFor = (producer: Pick<Producer, "id">) => `${PREFIX}:${producer.id}:V1`;

export function findProducerByPayload(payload: string, producers: Producer[]): Producer | null {
  const parts = payload.trim().split(":");
  if (parts.length < 3 || parts[0] !== PREFIX) return null;
  const key = parts.slice(1, -1).join(":");
  return producers.find((p) => p.published && (p.id === key || p.slug === key)) ?? null;
}
