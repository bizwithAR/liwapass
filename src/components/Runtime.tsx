import { useEffect, useMemo, useRef, useState, createContext, useContext, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import { useConfig } from "@/config/store";
import { findTheme, themeToCssVars, allThemes } from "@/config/themes";
import type { Theme } from "@/config/types";
import { safeLocalGet, safeLocalRemove, safeLocalSet } from "@/lib/utils";

/* ---------------- Theme ---------------- */

const VISITOR_KEY = "liwa:visitor-theme";
const THEME_CACHE_KEY = "liwa:theme-cache";

type ThemeCtx = { theme: Theme; themes: Theme[]; visitorChoice: string | null; setVisitorTheme: (id: string | null) => void; canChoose: boolean };
const ThemeContext = createContext<ThemeCtx | null>(null);
export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme outside provider");
  return ctx;
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { appearance } = useConfig();
  const [visitorChoice, setChoice] = useState<string | null>(() => safeLocalGet(VISITOR_KEY));
  const [systemDark, setSystemDark] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const themes = useMemo(() => allThemes(appearance.customThemes), [appearance.customThemes]);
  const offered = useMemo(() => themes.filter((t) => appearance.visitorThemeIds.includes(t.id)), [themes, appearance.visitorThemeIds]);
  const canChoose = appearance.allowVisitorThemes && offered.length > 1;

  const theme = useMemo(() => {
    if (canChoose && visitorChoice && offered.some((t) => t.id === visitorChoice)) return findTheme(visitorChoice, appearance.customThemes);
    const base = findTheme(appearance.themeId, appearance.customThemes);
    if (appearance.followSystem && systemDark && base.mode === "light") return findTheme(appearance.darkThemeId, appearance.customThemes);
    return base;
  }, [canChoose, visitorChoice, offered, appearance, systemDark]);

  useEffect(() => {
    const root = document.documentElement;
    const vars = themeToCssVars(theme);
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
    root.dataset["mode"] = theme.mode;
    root.dataset["theme"] = theme.id;
    safeLocalSet(THEME_CACHE_KEY, JSON.stringify({ vars, mode: theme.mode }));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.colors.background);
  }, [theme]);

  const setVisitorTheme = (id: string | null) => {
    setChoice(id);
    if (id) safeLocalSet(VISITOR_KEY, id);
    else safeLocalRemove(VISITOR_KEY);
  };

  return <ThemeContext.Provider value={{ theme, themes: offered, visitorChoice, setVisitorTheme, canChoose }}>{children}</ThemeContext.Provider>;
}

/* ---------------- Appearance attributes + document meta ---------------- */

export function AppearanceAttributes() {
  const { appearance, effects, site } = useConfig();
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin") || pathname.startsWith("/business");

  useEffect(() => {
    const root = document.documentElement;
    root.dataset["font"] = appearance.fontPreset;
    root.dataset["radius"] = appearance.radius;
    root.dataset["metal"] = effects.liquidButtons.metal;
    root.dataset["liquid"] = effects.liquidButtons.enabled ? "on" : "off";
    root.dataset["reveal"] = effects.reveal ? "on" : "off";
    root.dataset["islandStyle"] = effects.island.style;
    root.style.setProperty("--metal-speed", `${effects.liquidButtons.speed}s`);
    root.dataset["island"] = isAdmin ? "off" : effects.island.enabled ? effects.island.position : "classic";
  }, [appearance.fontPreset, appearance.radius, effects, isAdmin]);

  useEffect(() => {
    document.querySelector('meta[name="description"]')?.setAttribute("content", site.metaDescription);
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (link && site.logoUrl) {
      link.href = site.logoUrl;
      link.removeAttribute("type");
    }
  }, [site.metaDescription, site.logoUrl]);

  return null;
}

export function usePageTitle(title?: string) {
  const { site } = useConfig();
  useEffect(() => {
    document.title = title ? `${title} · ${site.name}` : `${site.name} · ${site.tagline}`;
  }, [title, site.name, site.tagline]);
}

/* ---------------- Smooth scroll (Lenis) ---------------- */

type ScrollCtx = { scrollTo: (target: string | number, offset?: number) => void };
const ScrollContext = createContext<ScrollCtx>({
  scrollTo: (t, offset = 0) => {
    if (typeof t === "number") return window.scrollTo({ top: t, behavior: "smooth" });
    document.querySelector(t)?.scrollIntoView({ behavior: "smooth" });
    void offset;
  },
});
export const useScroll = () => useContext(ScrollContext);

export function SmoothScroll({ children }: { children: ReactNode }) {
  const { effects } = useConfig();
  const { pathname } = useLocation();
  const lenisRef = useRef<Lenis | null>(null);
  const [, force] = useState(0);
  const isAdmin = pathname.startsWith("/admin");
  const { enabled, duration, wheelMultiplier } = effects.smoothScroll;

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!enabled || reduce || isAdmin) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      force((n) => n + 1);
      return;
    }
    const lenis = new Lenis({ duration, wheelMultiplier, smoothWheel: true, autoRaf: true, anchors: false });
    lenisRef.current = lenis;
    force((n) => n + 1);
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enabled, duration, wheelMultiplier, isAdmin]);

  // Start every page at the top.
  useEffect(() => {
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  const value = useMemo<ScrollCtx>(
    () => ({
      scrollTo: (target, offset = -16) => {
        if (lenisRef.current) lenisRef.current.scrollTo(target as never, { offset, duration: 1.4 });
        else if (typeof target === "number") window.scrollTo({ top: target, behavior: "smooth" });
        else document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lenisRef.current],
  );

  return <ScrollContext.Provider value={value}>{children}</ScrollContext.Provider>;
}
