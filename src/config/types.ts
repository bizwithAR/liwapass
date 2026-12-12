export type IconName =
  | "home" | "map" | "qr" | "ticket" | "user" | "compass" | "calendar" | "info" | "history"
  | "sparkles" | "leaf" | "heart" | "star" | "gift" | "mail" | "camera" | "wheat" | "utensils"
  | "mountain" | "palette" | "sun" | "store" | "hand" | "globe" | "search" | "pin";

export type MetalStyle = "gold" | "silver" | "chrome" | "copper" | "theme" | "glass";
export type FontPreset = "manrope-fraunces" | "inter-playfair" | "system";
export type RadiusPreset = "sharp" | "soft" | "round";

export type ThemeColors = {
  background: string;
  foreground: string;
  card: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  accent2: string;
  border: string;
  input: string;
  highlight: string;
  highlightForeground: string;
  success: string;
  successForeground: string;
};

export type Theme = {
  id: string;
  name: string;
  mode: "light" | "dark";
  colors: ThemeColors;
  builtin?: boolean;
};

export type NavItem = {
  id: string;
  label: string;
  path: string;
  icon: IconName;
  enabled: boolean;
  island: boolean;
  header: boolean;
};

export type ProducerType = { key: string; label: string };

export type Product = { id: string; name: string; description: string; image: string };
export type ProducerExperience = { id: string; title: string; description: string };

export type Producer = {
  id: string;
  slug: string;
  name: string;
  typeKey: string;
  description: string;
  location: string;
  story: string;
  image: string;
  logoImage: string;
  tone: string;
  email: string;
  lat: number | null;
  lng: number | null;
  published: boolean;
  products: Product[];
  experiences: ProducerExperience[];
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  image: string;
  icon: IconName;
  typeKeys: string[];
  trailNote: string;
  eventNote: string;
  showOnHome: boolean;
};

export type Experience = {
  id: string;
  title: string;
  detail: string;
  image: string;
  icon: IconName;
  published: boolean;
};

export type Reward = { id: string; title: string; description: string; points: number };
export type AboutValue = { id: string; title: string; text: string };

export type PageCopy = Record<string, string>;

export type SiteConfig = {
  version: number;
  updatedAt: number;
  site: {
    name: string;
    tagline: string;
    region: string;
    metaDescription: string;
    logoUrl: string;
    logoIcon: IconName;
    footerLeft: string;
    footerRight: string;
    showDemoBadges: boolean;
    demoBadgeText: string;
    contactEmail: string;
    showAdminLink: boolean;
  };
  appearance: {
    themeId: string;
    followSystem: boolean;
    darkThemeId: string;
    allowVisitorThemes: boolean;
    visitorThemeIds: string[];
    customThemes: Theme[];
    fontPreset: FontPreset;
    radius: RadiusPreset;
  };
  effects: {
    smoothScroll: { enabled: boolean; duration: number; wheelMultiplier: number };
    liquidButtons: { enabled: boolean; metal: MetalStyle; speed: number };
    island: {
      enabled: boolean;
      position: "bottom" | "top";
      desktopMode: "expanded" | "compact";
      notifications: boolean;
      style: "solid" | "glass";
    };
    reveal: boolean;
  };
  language: { rtlToggle: boolean };
  navigation: NavItem[];
  home: {
    sections: { intro: boolean; destinations: boolean; mapTeaser: boolean; categories: boolean; producers: boolean; experiences: boolean; seasonal: boolean };
    hero: Record<string, string>;
    intro: Record<string, string>;
    destinations: Record<string, string>;
    mapTeaser: Record<string, string>;
    featured: Record<string, string>;
    categoriesStrip: Record<string, string>;
    producers: Record<string, string> & { maxItems: string };
    experiences: Record<string, string>;
    seasonal: Record<string, string>;
  };
  types: ProducerType[];
  categories: Category[];
  producers: Producer[];
  experiences: Experience[];
  rewards: Reward[];
  aboutValues: AboutValue[];
  points: { startingPoints: number; checkInPoints: number; windowDays: number; allowSimulation: boolean };
  pages: Record<string, PageCopy>;
};
