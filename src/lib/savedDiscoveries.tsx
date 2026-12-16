import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { SiteConfig } from "@/config/types";
import type { PublicBusiness } from "@/lib/publicBusinesses";
import { getSupabase } from "@/lib/supabase";
import { useVisitorAuth } from "@/lib/visitorAuth";

export type SavedDiscoveryType = "destination" | "experience" | "business";
export type SavedDiscoveryRef = {
  user_id: string;
  item_type: SavedDiscoveryType;
  item_id: string;
  created_at: string;
};
export type ResolvedSavedDiscovery = {
  ref: SavedDiscoveryRef;
  name: string;
  description: string;
  image: string;
  category: "Destination" | "Experience" | "Business";
  href: string;
};

type SavedDiscoveriesValue = {
  items: SavedDiscoveryRef[];
  loading: boolean;
  error: string;
  isSaved: (type: SavedDiscoveryType, id: string) => boolean;
  toggle: (type: SavedDiscoveryType, id: string) => Promise<void>;
  remove: (type: SavedDiscoveryType, id: string) => Promise<void>;
  refresh: () => void;
};

const SavedDiscoveriesContext = createContext<SavedDiscoveriesValue | null>(null);

function message(error: unknown) {
  return error instanceof Error ? error.message : "Could not update saved discoveries.";
}

export function SavedDiscoveriesProvider({ children }: { children: ReactNode }) {
  const { user } = useVisitorAuth();
  const [items, setItems] = useState<SavedDiscoveryRef[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    if (!user) {
      setItems([]);
      setLoading(false);
      setError("");
      return () => { active = false; };
    }
    setItems([]);
    setLoading(true);
    setError("");
    void (async () => {
      try {
        const sb = await getSupabase();
        const { data, error: queryError } = await sb
          .from("saved_discoveries")
          .select("user_id,item_type,item_id,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(500);
        if (queryError) throw queryError;
        if (active) setItems((data ?? []) as SavedDiscoveryRef[]);
      } catch (err) {
        if (active) setError(message(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.id, reloadKey]);

  const isSaved = useCallback((type: SavedDiscoveryType, id: string) =>
    items.some((item) => item.item_type === type && item.item_id === id), [items]);

  const remove = useCallback(async (type: SavedDiscoveryType, id: string) => {
    if (!user) throw new Error("Sign in to manage saved discoveries.");
    const prior = items.find((item) => item.item_type === type && item.item_id === id);
    if (!prior) return;
    setItems((current) => current.filter((item) => !(item.item_type === type && item.item_id === id)));
    try {
      const sb = await getSupabase();
      const { error: deleteError } = await sb.from("saved_discoveries")
        .delete().eq("user_id", user.id).eq("item_type", type).eq("item_id", id);
      if (deleteError) throw deleteError;
    } catch (err) {
      setItems((current) => current.some((item) => item.item_type === type && item.item_id === id) ? current : [prior, ...current]);
      throw new Error(message(err));
    }
  }, [items, user]);

  const toggle = useCallback(async (type: SavedDiscoveryType, id: string) => {
    if (isSaved(type, id)) {
      await remove(type, id);
      return;
    }
    if (!user) throw new Error("Sign in to save discoveries.");
    const optimistic: SavedDiscoveryRef = { user_id: user.id, item_type: type, item_id: id, created_at: new Date().toISOString() };
    setItems((current) => current.some((item) => item.item_type === type && item.item_id === id) ? current : [optimistic, ...current]);
    try {
      const sb = await getSupabase();
      const { error: insertError } = await sb.from("saved_discoveries").upsert(optimistic, {
        onConflict: "user_id,item_type,item_id",
        ignoreDuplicates: true,
      });
      if (insertError) throw insertError;
    } catch (err) {
      setItems((current) => current.filter((item) => !(item.item_type === type && item.item_id === id)));
      throw new Error(message(err));
    }
  }, [isSaved, remove, user]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);
  const value = useMemo(() => ({ items, loading, error, isSaved, toggle, remove, refresh }), [items, loading, error, isSaved, toggle, remove, refresh]);
  return <SavedDiscoveriesContext.Provider value={value}>{children}</SavedDiscoveriesContext.Provider>;
}

export function useSavedDiscoveries() {
  const context = useContext(SavedDiscoveriesContext);
  if (!context) throw new Error("useSavedDiscoveries must be used inside <SavedDiscoveriesProvider>");
  return context;
}

export function resolveSavedDiscovery(ref: SavedDiscoveryRef, config: SiteConfig, businesses: PublicBusiness[]): ResolvedSavedDiscovery {
  if (ref.item_type === "destination") {
    const producerId = ref.item_id.startsWith("producer:") ? ref.item_id.slice("producer:".length) : ref.item_id;
    const producer = config.producers.find((item) => item.id === producerId);
    if (producer) return { ref, name: producer.name, description: producer.description, image: producer.image, category: "Destination", href: `/producers/${producer.slug}` };
    return { ref, name: "Saved destination unavailable", description: "This destination is no longer listed.", image: "", category: "Destination", href: "/producers" };
  }

  if (ref.item_type === "experience") {
    if (ref.item_id.startsWith("site:")) {
      const id = ref.item_id.slice("site:".length);
      const experience = config.experiences.find((item) => item.id === id);
      if (experience) return { ref, name: experience.title, description: experience.detail, image: experience.image, category: "Experience", href: `/experiences#site-experience-${encodeURIComponent(id)}` };
      return { ref, name: "Saved experience unavailable", description: "This experience is no longer listed.", image: "", category: "Experience", href: "/experiences" };
    }
    if (ref.item_id.startsWith("producer:")) {
      const [producerId, experienceId] = ref.item_id.slice("producer:".length).split(":");
      const producer = config.producers.find((item) => item.id === producerId);
      const experience = producer?.experiences.find((item) => item.id === experienceId);
      if (producer && experience) return { ref, name: experience.title, description: experience.description, image: producer.image, category: "Experience", href: `/producers/${producer.slug}` };
    }
    return { ref, name: "Saved experience unavailable", description: "This experience is no longer listed.", image: "", category: "Experience", href: "/experiences" };
  }

  const business = businesses.find((item) => item.id === ref.item_id);
  if (business) return {
    ref,
    name: business.name,
    description: business.short_description || business.description || "",
    image: business.cover_image_url || business.logo_url || "",
    category: "Business",
    href: `/businesses/${business.id}`,
  };
  return { ref, name: "Saved business unavailable", description: "This business listing is no longer available.", image: "", category: "Business", href: `/businesses/${encodeURIComponent(ref.item_id)}` };
}
