import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Page } from "@/components/Page";
import { EmptyState } from "@/components/ui/bits";
import { useConfig } from "@/config/store";
import { typeLabel, usePublishedProducers } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import { businessLocation, excludeProducerNameDuplicates, usePublicBusinesses } from "@/lib/publicBusinesses";

type MapLocation = { id: string; name: string; location: string; category: string; lat: number; lng: number; href: string; kind: "producer" | "business" };

/** An embedded map normally traps scrolling (and smooth scroll disables iframes). Tap to use it, move away to scroll again. */
function MapFrame({ src }: { src: string }) {
  const [active, setActive] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setActive(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setActive(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [active]);
  return (
    <div ref={box} className="relative" onPointerLeave={(e) => e.pointerType === "mouse" && setActive(false)}>
      <iframe key={src} title="Map of producers and local businesses" src={src} loading="lazy" data-active={active} className="block h-[22rem] w-full border-0 sm:h-[30rem] lg:h-[34rem]" />
      {!active ? (
        <button type="button" onClick={() => setActive(true)} aria-label="Activate the map to pan and zoom" className="absolute inset-0 flex items-end justify-center bg-transparent pb-4">
          <span className="rounded-full bg-primary/90 px-4 py-2 text-xs font-bold text-primary-foreground shadow-lg backdrop-blur-sm">Tap to move the map</span>
        </button>
      ) : null}
    </div>
  );
}

export default function MapPage() {
  const config = useConfig();
  const copy = config.pages["map"]!;
  const producers = usePublishedProducers();
  const businessFeed = usePublicBusinesses();
  const located = useMemo<MapLocation[]>(() => [
    ...producers.filter((p) => p.lat != null && p.lng != null).map((p) => ({ id: `p-${p.id}`, name: p.name, location: p.location, category: typeLabel(config, p.typeKey), lat: p.lat!, lng: p.lng!, href: `/producers/${p.slug}`, kind: "producer" as const })),
    ...excludeProducerNameDuplicates(businessFeed.businesses, producers.map((producer) => producer.name)).filter((b) => b.latitude != null && b.longitude != null).map((b) => ({ id: `b-${b.id}`, name: b.name, location: businessLocation(b), category: b.category || "Local business", lat: b.latitude!, lng: b.longitude!, href: `/businesses/${b.id}`, kind: "business" as const })),
  ], [producers, businessFeed.businesses, config]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = located.find((p) => p.id === selectedId) ?? null;

  const src = useMemo(() => {
    if (!located.length) return "";
    if (selected && selected.lat != null && selected.lng != null) {
      const { lat, lng } = selected;
      return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.03},${lat - 0.02},${lng + 0.03},${lat + 0.02}&layer=mapnik&marker=${lat},${lng}`;
    }
    const lats = located.map((p) => p.lat as number);
    const lngs = located.map((p) => p.lng as number);
    const pad = 0.15;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(...lngs) - pad},${Math.min(...lats) - pad},${Math.max(...lngs) + pad},${Math.max(...lats) + pad}&layer=mapnik`;
  }, [located, selected]);

  return (
    <Page title="Map">
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pb-24">
        <div className="max-w-3xl">
          <p className="eyebrow">{copy["eyebrow"]}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">{copy["text"]}</p>
        </div>

        {located.length === 0 ? (
          <div className="mt-10"><EmptyState icon={<MapPin className="h-6 w-6" />} title="Nothing to show yet" text={copy["emptyText"]} /></div>
        ) : (
          <div className="mt-10 grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <div className="order-2 flex max-h-[34rem] flex-col gap-2 overflow-y-auto pe-1 lg:order-1" data-lenis-prevent>
              <button type="button" onClick={() => setSelectedId(null)} className={cn("rounded-[var(--radius-3)] border px-4 py-3 text-start text-sm font-bold transition-colors", !selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-accent")}>
                Show everyone
              </button>
              {located.map((p) => {
                const on = p.id === selectedId;
                return (
                  <button key={p.id} type="button" onClick={() => setSelectedId(p.id)} aria-pressed={on} className={cn("rounded-[var(--radius-3)] border px-4 py-3 text-start transition-colors", on ? "border-accent bg-highlight text-highlight-foreground" : "border-border bg-card hover:border-accent")}>
                    <span className="block text-sm font-bold">{p.name}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-xs opacity-75"><MapPin className="h-3.5 w-3.5 text-accent" />{p.location} · {p.category}</span>
                  </button>
                );
              })}
            </div>
            <div className="order-1 lg:order-2">
              <div className="overflow-hidden rounded-[var(--radius-5)] border border-border bg-card shadow-[var(--shadow-card)]">
                <MapFrame src={src} />
              </div>
              {selected ? (
                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                  {selected.kind === "business" ? <Link to={selected.href} className="link-underline inline-flex items-center gap-1.5">View business <ExternalLink className="h-3.5 w-3.5" /></Link> : null}
                  <a className="link-underline inline-flex items-center gap-1.5" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}>Directions in Google Maps <ExternalLink className="h-3.5 w-3.5" /></a>
                  <a className="link-underline inline-flex items-center gap-1.5" target="_blank" rel="noreferrer" href={`https://maps.apple.com/?daddr=${selected.lat},${selected.lng}`}>Apple Maps <ExternalLink className="h-3.5 w-3.5" /></a>
                </div>
              ) : null}
            </div>
          </div>
        )}
        {businessFeed.status === "error" ? <p role="status" className="mt-4 text-xs text-muted-foreground">Local business locations are unavailable; existing producer locations remain available.</p> : null}
      </section>
    </Page>
  );
}
