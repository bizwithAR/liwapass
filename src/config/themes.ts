import type { Theme, ThemeColors } from "./types";

export const THEME_COLOR_FIELDS: { key: keyof ThemeColors; label: string; group: string }[] = [
  { key: "background", label: "Page background", group: "Surfaces" },
  { key: "card", label: "Cards", group: "Surfaces" },
  { key: "secondary", label: "Soft panels & chips", group: "Surfaces" },
  { key: "muted", label: "Muted panels", group: "Surfaces" },
  { key: "highlight", label: "Highlight panels", group: "Surfaces" },
  { key: "foreground", label: "Body text", group: "Text" },
  { key: "mutedForeground", label: "Secondary text", group: "Text" },
  { key: "secondaryForeground", label: "Text on soft panels", group: "Text" },
  { key: "highlightForeground", label: "Text on highlight", group: "Text" },
  { key: "primary", label: "Primary (brand)", group: "Brand" },
  { key: "primaryForeground", label: "Text on primary", group: "Brand" },
  { key: "accent", label: "Accent", group: "Brand" },
  { key: "accentForeground", label: "Text on accent", group: "Brand" },
  { key: "accent2", label: "Second accent (labels)", group: "Brand" },
  { key: "border", label: "Borders", group: "Lines" },
  { key: "input", label: "Input borders", group: "Lines" },
  { key: "success", label: "Success", group: "Status" },
  { key: "successForeground", label: "Text on success", group: "Status" },
];

export const BUILTIN_THEMES: Theme[] = [
  {
    id: "oasis",
    name: "Oasis",
    mode: "light",
    builtin: true,
    colors: {
      background: "#fcf9f3", foreground: "#243b2e", card: "#ffffff",
      primary: "#243b2e", primaryForeground: "#fcf9f3",
      secondary: "#f2e5d0", secondaryForeground: "#243b2e",
      muted: "#f7f1e8", mutedForeground: "#667064",
      accent: "#c49a62", accentForeground: "#243b2e", accent2: "#a65e40",
      border: "#e7ddd0", input: "#d8cbbb",
      highlight: "#ead4ad", highlightForeground: "#243b2e",
      success: "#3f7657", successForeground: "#f8fff9",
    },
  },
  {
    id: "oasis-night",
    name: "Oasis Night",
    mode: "dark",
    builtin: true,
    colors: {
      background: "#17251d", foreground: "#f7f1e8", card: "#203329",
      primary: "#d5b17d", primaryForeground: "#243b2e",
      secondary: "#354b3d", secondaryForeground: "#f7f1e8",
      muted: "#263a2e", mutedForeground: "#c2c8bf",
      accent: "#d5b17d", accentForeground: "#243b2e", accent2: "#d98b68",
      border: "#3a5142", input: "#4b6353",
      highlight: "#6f5b3d", highlightForeground: "#fff8ec",
      success: "#6ca47d", successForeground: "#102016",
    },
  },
  {
    id: "dune",
    name: "Dune",
    mode: "light",
    builtin: true,
    colors: {
      background: "#f8efe2", foreground: "#3a2418", card: "#fffaf2",
      primary: "#8a3f24", primaryForeground: "#fff6ea",
      secondary: "#efd9ba", secondaryForeground: "#3a2418",
      muted: "#f3e5cf", mutedForeground: "#76604f",
      accent: "#d99a3d", accentForeground: "#3a2418", accent2: "#a8412a",
      border: "#e3cfb0", input: "#d2b998",
      highlight: "#f0cf94", highlightForeground: "#3a2418",
      success: "#4f7a4a", successForeground: "#f6fff3",
    },
  },
  {
    id: "midnight",
    name: "Midnight Dunes",
    mode: "dark",
    builtin: true,
    colors: {
      background: "#0f1524", foreground: "#eef0f6", card: "#172037",
      primary: "#e6c27a", primaryForeground: "#1a1405",
      secondary: "#222d4a", secondaryForeground: "#eef0f6",
      muted: "#1a2440", mutedForeground: "#a9b1c7",
      accent: "#e6c27a", accentForeground: "#1a1405", accent2: "#f0956f",
      border: "#2b3857", input: "#3a4a72",
      highlight: "#3a3a5c", highlightForeground: "#fdf6e4",
      success: "#6fc09a", successForeground: "#08241a",
    },
  },
  {
    id: "lagoon",
    name: "Lagoon",
    mode: "light",
    builtin: true,
    colors: {
      background: "#f2f8f7", foreground: "#0f3b40", card: "#ffffff",
      primary: "#0f5560", primaryForeground: "#f2fbfa",
      secondary: "#d6ebe8", secondaryForeground: "#0f3b40",
      muted: "#e8f3f1", mutedForeground: "#51727a",
      accent: "#e0a14e", accentForeground: "#2c1c05", accent2: "#c8553d",
      border: "#cfe3e0", input: "#b4d0cc",
      highlight: "#f6dfb4", highlightForeground: "#2c1c05",
      success: "#2f8068", successForeground: "#f2fffa",
    },
  },
  {
    id: "saffron-rose",
    name: "Saffron Rose",
    mode: "light",
    builtin: true,
    colors: {
      background: "#fdf4f0", foreground: "#4a1a28", card: "#fffbf9",
      primary: "#7d2b3e", primaryForeground: "#fff4ef",
      secondary: "#f6d9d2", secondaryForeground: "#4a1a28",
      muted: "#f9e8e2", mutedForeground: "#85606a",
      accent: "#e4a43c", accentForeground: "#3a2305", accent2: "#b9453d",
      border: "#efd3cb", input: "#e0b9b0",
      highlight: "#f8dca4", highlightForeground: "#3a2305",
      success: "#4b7f58", successForeground: "#f4fff6",
    },
  },
  {
    id: "sage-stone",
    name: "Sage Stone",
    mode: "light",
    builtin: true,
    colors: {
      background: "#f4f5ef", foreground: "#26332b", card: "#fdfdfa",
      primary: "#3b5646", primaryForeground: "#f5f8f2",
      secondary: "#dfe5d6", secondaryForeground: "#26332b",
      muted: "#eaede3", mutedForeground: "#667267",
      accent: "#a9b25a", accentForeground: "#26301a", accent2: "#8a6a45",
      border: "#dbe0d1", input: "#c2cab7",
      highlight: "#e4e8c4", highlightForeground: "#26301a",
      success: "#4a8059", successForeground: "#f3fff6",
    },
  },
  {
    id: "graphite",
    name: "Graphite",
    mode: "dark",
    builtin: true,
    colors: {
      background: "#121315", foreground: "#ececec", card: "#1b1c1f",
      primary: "#e9e6df", primaryForeground: "#18181a",
      secondary: "#2a2b2f", secondaryForeground: "#ececec",
      muted: "#202125", mutedForeground: "#a3a4aa",
      accent: "#cdb78a", accentForeground: "#1d1810", accent2: "#d98770",
      border: "#2f3035", input: "#41424a",
      highlight: "#3b362a", highlightForeground: "#f6efdc",
      success: "#72b38c", successForeground: "#0a1d12",
    },
  },
];

export const DEFAULT_THEME_ID = "oasis";
export const DEFAULT_DARK_THEME_ID = "oasis-night";

export function allThemes(custom: Theme[]): Theme[] {
  return [...BUILTIN_THEMES, ...custom];
}

export function findTheme(id: string, custom: Theme[]): Theme {
  return allThemes(custom).find((t) => t.id === id) ?? BUILTIN_THEMES[0]!;
}

const cssName = (k: string) => k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

/** Map a theme to the CSS custom properties the stylesheet consumes. */
export function themeToCssVars(theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(theme.colors)) vars[`--${cssName(key)}`] = value;
  vars["--ring"] = theme.colors.accent;
  vars["--destructive"] = theme.colors.accent2;
  return vars;
}
