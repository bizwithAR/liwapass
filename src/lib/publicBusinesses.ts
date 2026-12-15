import { useEffect, useSyncExternalStore } from "react";
import { cloudEnabled, getSupabase } from "@/lib/supabase";

export type PublicBusiness = {
  id: string;
  name: string;
  category: string | null;
  short_description: string | null;
  description: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  address: string | null;
  area: string | null;
  emirate: string | null;
  latitude: number | null;
  longitude: number | null;
};

type FeedStatus = "idle" | "loading" | "ready" | "error" | "unavailable";
type FeedSnapshot = { status: FeedStatus; businesses: PublicBusiness[]; error: string };
const EMPTY: FeedSnapshot = { status: "idle", businesses: [], error: "" };
const CACHE_MS = 30_000;
const PAGE_SIZE = 500;

let snapshot = EMPTY;
let fetchedAt = 0;
let inFlight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: FeedSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

export async function refreshPublicBusinesses(force = false): Promise<void> {
  if (!cloudEnabled) {
    publish({ status: "unavailable", businesses: [], error: "" });
    return;
  }
  if (inFlight) return inFlight;
  if (!force && snapshot.status === "ready" && Date.now() - fetchedAt < CACHE_MS) return;

  publish({ status: "loading", businesses: snapshot.businesses, error: "" });
  inFlight = (async () => {
    try {
      const sb = await getSupabase();
      const { data, error } = await sb
        .from("public_businesses")
        .select("id,name,category,short_description,description,logo_url,cover_image_url,address,area,emirate,latitude,longitude")
        .order("name", { ascending: true })
        .limit(PAGE_SIZE);
      if (error) throw error;

      const seen = new Set<string>();
      const businesses = ((data ?? []) as PublicBusiness[]).filter((business) => {
        if (!business.id || seen.has(business.id)) return false;
        seen.add(business.id);
        return true;
      }).map((business) => ({
        ...business,
        latitude: business.latitude == null || !Number.isFinite(Number(business.latitude)) ? null : Number(business.latitude),
        longitude: business.longitude == null || !Number.isFinite(Number(business.longitude)) ? null : Number(business.longitude),
      }));
      fetchedAt = Date.now();
      publish({ status: "ready", businesses, error: "" });
    } catch (error) {
      publish({
        status: "error",
        businesses: snapshot.businesses,
        error: error instanceof Error ? error.message : "Could not load local businesses.",
      });
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

export function usePublicBusinesses() {
  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    void refreshPublicBusinesses();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshPublicBusinesses();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);
  return value;
}

export function businessTypeKey(category: string | null | undefined, types: Array<{ key: string; label: string }>) {
  const normalized = category?.trim().toLocaleLowerCase();
  if (!normalized) return null;
  return types.find((type) => type.label.trim().toLocaleLowerCase() === normalized)?.key ?? null;
}

export function businessLocation(business: PublicBusiness) {
  return [business.address, business.area, business.emirate].filter((part): part is string => Boolean(part?.trim())).join(", ");
}

/** Avoid duplicate cards when an admin-managed producer already has the same name. */
export function excludeProducerNameDuplicates(businesses: PublicBusiness[], producerNames: string[]) {
  const existing = new Set(producerNames.map((name) => name.trim().normalize("NFKC").toLocaleLowerCase()).filter(Boolean));
  return businesses.filter((business) => !existing.has(business.name.trim().normalize("NFKC").toLocaleLowerCase()));
}
