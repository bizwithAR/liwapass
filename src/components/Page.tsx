import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, MapPin } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteLayout";
import { usePageTitle } from "@/components/Runtime";
import { DemoBadge } from "@/components/ui/bits";
import { SafeImage } from "@/components/ui/SafeImage";
import { useConfig } from "@/config/store";
import { typeLabel } from "@/lib/selectors";
import type { Producer } from "@/config/types";
import { SavedDiscoveryButton } from "@/components/SavedDiscoveryButton";

export function Page({ title, children, footer = true }: { title?: string; children: ReactNode; footer?: boolean }) {
  usePageTitle(title);
  return (
    <main>
      <SiteHeader />
      {children}
      {footer ? <SiteFooter /> : null}
    </main>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="mb-7 inline-flex items-center gap-2 text-xs font-bold text-muted-foreground no-underline transition-colors hover:text-primary">
      <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {children}
    </Link>
  );
}

export function ProducerCard({ producer }: { producer: Producer }) {
  const cfg = useConfig();
  return (
    <article className="group relative overflow-hidden rounded-[var(--radius-4)] border border-border bg-card shadow-[var(--shadow-card)] lift">
      <div className="relative h-56 overflow-hidden" style={{ backgroundColor: producer.tone }}>
        <SafeImage src={producer.image} tone={producer.tone} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute start-4 top-4">
          <DemoBadge />
        </div>
        <div className="absolute end-4 top-4 z-20">
          <SavedDiscoveryButton type="destination" itemId={`producer:${producer.id}`} name={producer.name} />
        </div>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-accent2">{typeLabel(cfg, producer.typeKey)}</p>
            <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.03em] text-primary">
              <Link to={`/producers/${producer.slug}`} className="no-underline after:absolute after:inset-0 after:content-['']">
                {producer.name}
              </Link>
            </h3>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
            <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
          </span>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{producer.description}</p>
        <div className="mt-5 flex items-center gap-1.5 border-t border-border pt-4 text-xs font-semibold text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-accent" />
          {producer.location}
        </div>
      </div>
    </article>
  );
}
