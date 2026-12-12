import { useMemo } from "react";
import { useConfig } from "@/config/store";
import type { Category, Producer, SiteConfig } from "@/config/types";

export const typeLabel = (config: SiteConfig, key: string) => config.types.find((t) => t.key === key)?.label ?? key;

export function usePublishedProducers(): Producer[] {
  const { producers } = useConfig();
  return useMemo(() => producers.filter((p) => p.published), [producers]);
}

export function producersForCategory(category: Category, producers: Producer[]) {
  return producers.filter((p) => category.typeKeys.includes(p.typeKey));
}

export function categoryImage(category: Category, producers: Producer[]) {
  if (category.image) return category.image;
  return producersForCategory(category, producers)[0]?.image ?? "";
}

export const matchesQuery = (query: string, ...values: Array<string | undefined>) => {
  const q = query.trim().toLowerCase();
  return !q || values.join(" ").toLowerCase().includes(q);
};
