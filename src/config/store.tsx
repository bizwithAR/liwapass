import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEFAULT_CONFIG } from "./defaults";
import type { SiteConfig } from "./types";
import { cloudEnabled, fetchRemoteConfig, saveRemoteConfig, uploadAsset } from "@/lib/supabase";
import { blobToDataUrl, resizeImage } from "@/lib/images";
import { deepMerge, safeLocalGet, safeLocalRemove, safeLocalSet } from "@/lib/utils";

/** cloud = Supabase (changes are published to every visitor); local = this browser only. */
export type StoreMode = "cloud" | "local";

type SaveResult = { ok: true } | { ok: false; error: string };

type ConfigContextValue = {
  config: SiteConfig;
  saved: SiteConfig;
  ready: boolean;
  mode: StoreMode;
  dirty: boolean;
  update: (mutate: (draft: SiteConfig) => void) => void;
  replaceAll: (next: SiteConfig) => void;
  discard: () => void;
  resetToDefaults: () => void;
  save: () => Promise<SaveResult>;
  uploadImage: (file: File) => Promise<string>;
  clearLocal: () => void;
};

const STORAGE_KEY = "liwa:config";

/** Local mode only: an optional site-config.json shipped in /public. */
async function fetchPublishedFile(): Promise<SiteConfig | null> {
  try {
    const res = await fetch("/site-config.json", { cache: "no-cache" });
    if (!res.ok || !(res.headers.get("content-type") || "").includes("application/json")) return null;
    return (await res.json()) as SiteConfig;
  } catch {
    return null;
  }
}

export function normalizeConfig(input: unknown): SiteConfig {
  const merged = deepMerge(DEFAULT_CONFIG, input);
  const aiGuide = DEFAULT_CONFIG.navigation.find((item) => item.id === "nav-ai-guide");
  if (aiGuide) {
    const navigation = merged.navigation.filter((item) => item.id !== aiGuide.id && item.path !== aiGuide.path);
    const mapIndex = navigation.findIndex((item) => item.path === "/map");
    navigation.splice(mapIndex < 0 ? navigation.length : mapIndex, 0, { ...aiGuide });
    merged.navigation = navigation;
  }
  // Arrays of records: make sure every record has the fields the UI expects.
  merged.producers = merged.producers.map((p) => ({
    ...p,
    products: Array.isArray(p.products) ? p.products : [],
    experiences: Array.isArray(p.experiences) ? p.experiences : [],
    published: p.published !== false,
    lat: typeof p.lat === "number" ? p.lat : null,
    lng: typeof p.lng === "number" ? p.lng : null,
    tone: p.tone || "#ead4ad",
    email: p.email || "",
  }));
  merged.categories = merged.categories.map((c) => ({ ...c, typeKeys: Array.isArray(c.typeKeys) ? c.typeKeys : [] }));
  return merged;
}

function readCache(): SiteConfig | null {
  const raw = safeLocalGet(STORAGE_KEY);
  if (!raw) return null;
  try {
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

const Ctx = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const cached = useMemo(() => readCache(), []);
  const [saved, setSaved] = useState<SiteConfig>(() => cached ?? normalizeConfig(DEFAULT_CONFIG));
  const [config, setConfig] = useState<SiteConfig>(saved);
  const mode: StoreMode = cloudEnabled ? "cloud" : "local";
  const [ready, setReady] = useState<boolean>(!!cached);
  const dirtyRef = useRef(false);
  const [dirty, setDirty] = useState(false);
  const cachedRef = useRef(cached);

  const markDirty = (v: boolean) => {
    dirtyRef.current = v;
    setDirty(v);
  };

  // Initial load. With Supabase keys: read the live config. Without: use the published
  // site-config.json (if any) or whatever this browser saved.
  useEffect(() => {
    let cancelled = false;
    const guard = setTimeout(() => !cancelled && setReady(true), 3000);
    (async () => {
      let remote: SiteConfig | null = null;

      if (cloudEnabled) {
        const res = await fetchRemoteConfig();
        if (cancelled) return;
        if (res.ok) {
          remote = normalizeConfig(res.config ?? DEFAULT_CONFIG);
          safeLocalSet(STORAGE_KEY, JSON.stringify(remote));
        }
        // If Supabase can't be reached we keep the last config this device saw.
      } else {
        const published = await fetchPublishedFile();
        if (cancelled) return;
        if (published) {
          const pub = normalizeConfig(published);
          const local = cachedRef.current;
          remote = local && local.updatedAt > pub.updatedAt ? local : pub;
        }
      }

      if (remote && !dirtyRef.current) {
        setSaved(remote);
        setConfig(remote);
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
      clearTimeout(guard);
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = useCallback((mutate: (draft: SiteConfig) => void) => {
    setConfig((prev) => {
      const next = structuredClone(prev);
      mutate(next);
      return next;
    });
    markDirty(true);
  }, []);

  const replaceAll = useCallback((next: SiteConfig) => {
    setConfig(normalizeConfig(next));
    markDirty(true);
  }, []);

  const discard = useCallback(() => {
    setConfig(saved);
    markDirty(false);
  }, [saved]);

  const resetToDefaults = useCallback(() => {
    setConfig(normalizeConfig(DEFAULT_CONFIG));
    markDirty(true);
  }, []);

  const save = useCallback(async (): Promise<SaveResult> => {
    const next: SiteConfig = { ...config, updatedAt: Date.now() };
    try {
      if (mode === "cloud") {
        await saveRemoteConfig(next);
        safeLocalSet(STORAGE_KEY, JSON.stringify(next));
      } else {
        const ok = safeLocalSet(STORAGE_KEY, JSON.stringify(next));
        if (!ok)
          return {
            ok: false,
            error: "This browser's storage is full. Use image links instead of uploads, or connect Supabase so images are stored online.",
          };
      }
      setSaved(next);
      setConfig(next);
      markDirty(false);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Could not save." };
    }
  }, [config, mode]);

  const uploadImage = useCallback(
    async (file: File) => {
      const blob = await resizeImage(file);
      if (mode === "cloud") {
        const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
        return uploadAsset(blob, `${file.name.replace(/\.[^.]+$/, "") || "image"}.${ext}`);
      }
      return blobToDataUrl(blob);
    },
    [mode],
  );

  const clearLocal = useCallback(() => {
    safeLocalRemove(STORAGE_KEY);
    setSaved(normalizeConfig(DEFAULT_CONFIG));
    setConfig(normalizeConfig(DEFAULT_CONFIG));
    markDirty(false);
  }, []);

  const value = useMemo<ConfigContextValue>(
    () => ({ config, saved, ready, mode, dirty, update, replaceAll, discard, resetToDefaults, save, uploadImage, clearLocal }),
    [config, saved, ready, mode, dirty, update, replaceAll, discard, resetToDefaults, save, uploadImage, clearLocal],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConfigStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useConfigStore must be used inside <ConfigProvider>");
  return ctx;
}

export const useConfig = () => useConfigStore().config;
