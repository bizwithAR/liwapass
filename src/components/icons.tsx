import {
  Calendar, Camera, Compass, Gift, Globe2, Hand, Heart, History, House, Info, Leaf, Mail, MapPin, Map as MapIcon,
  Mountain, Palette, QrCode, Search, Sparkles, Star, Store, SunMedium, Ticket, UserRound, Utensils, Wheat,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/config/types";

export const ICONS: Record<IconName, LucideIcon> = {
  home: House, map: MapIcon, qr: QrCode, ticket: Ticket, user: UserRound, compass: Compass, calendar: Calendar,
  info: Info, history: History, sparkles: Sparkles, leaf: Leaf, heart: Heart, star: Star, gift: Gift, mail: Mail,
  camera: Camera, wheat: Wheat, utensils: Utensils, mountain: Mountain, palette: Palette, sun: SunMedium,
  store: Store, hand: Hand, globe: Globe2, search: Search, pin: MapPin,
};

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const Cmp = ICONS[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}
