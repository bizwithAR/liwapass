import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export const fmt = (date: string | null | undefined): string => date
  ? new Date(date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
  : "—";

export const vis = (id: string): string => `Visitor ${String(id).slice(0, 4).toUpperCase()}`;

export function Pill({ s }: { s: string }) {
  return <span className={`pill ${s}`}>{s.replaceAll("_", " ")}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number | string }) {
  return <div className="glass metric"><Icon size={18} /><b>{value}</b><span>{label}</span></div>;
}
