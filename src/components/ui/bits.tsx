import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useConfig } from "@/config/store";

export function Badge({ variant = "reward", className, children }: { variant?: "reward" | "soft" | "success" | "outline"; className?: string; children: ReactNode }) {
  return <span className={cn("badge", `badge--${variant}`, className)}>{children}</span>;
}

/** The small "Demo content" tag. Hidden entirely when switched off in the admin panel. */
export function DemoBadge({ text, className }: { text?: string; className?: string }) {
  const { site } = useConfig();
  if (!site.showDemoBadges) return null;
  return <Badge className={className}>{text ?? site.demoBadgeText}</Badge>;
}

export function SectionHeading({ eyebrow, title, className, as: Tag = "h2" }: { eyebrow?: string; title: string; className?: string; as?: "h1" | "h2" }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <Tag className="text-3xl font-semibold tracking-[-0.035em] text-primary sm:text-4xl">{title}</Tag>
    </div>
  );
}

export function EmptyState({ icon, title, text, children }: { icon: ReactNode; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-4)] border border-dashed border-input bg-card px-6 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-accent">{icon}</div>
      <h2 className="mt-5 text-xl font-semibold text-primary">{title}</h2>
      {text ? <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">{text}</p> : null}
      {children ? <div className="mt-6 flex justify-center">{children}</div> : null}
    </div>
  );
}
