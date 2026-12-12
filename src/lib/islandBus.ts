import type { IconName } from "@/config/types";

export type IslandNotice = { title: string; text?: string; icon?: IconName; ttl?: number };
type Listener = (n: IslandNotice) => void;
const listeners = new Set<Listener>();

/** Show a short message in the morph island (e.g. "+50 points"). */
export const notifyIsland = (n: IslandNotice) => listeners.forEach((l) => l(n));
export const onIslandNotice = (l: Listener) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
