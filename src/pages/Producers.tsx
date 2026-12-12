import { useMemo, useState } from "react";
import { Filter, Search, Sparkles } from "lucide-react";
import { Page, ProducerCard } from "@/components/Page";
import { EmptyState } from "@/components/ui/bits";
import { useConfig } from "@/config/store";
import { matchesQuery, usePublishedProducers } from "@/lib/selectors";

export default function Producers() {
  const { pages, types, site } = useConfig();
  const copy = pages["producers"]!;
  const producers = usePublishedProducers();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");

  const list = useMemo(
    () => producers.filter((p) => (type === "all" || p.typeKey === type) && matchesQuery(query, p.name, p.description, p.location, ...p.products.map((x) => x.name))),
    [producers, query, type],
  );

  return (
    <Page title="Producers">
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pt-14">
        <div className="max-w-3xl">
          {copy["badge"] && site.showDemoBadges ? (
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-secondary px-3 py-1.5 text-xs font-bold text-primary">
              <Sparkles className="h-3.5 w-3.5 text-accent" fill="currentColor" /> {copy["badge"]}
            </div>
          ) : null}
          <h1 className="display text-5xl sm:text-6xl">
            {copy["titleStart"]} <span className="accent-serif">{copy["titleAccent"]}</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">{copy["text"]}</p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="relative max-w-2xl">
            <Search className="pointer-events-none absolute start-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={copy["searchPlaceholder"]} aria-label={copy["searchPlaceholder"]} className="field pill-input h-14 ps-12 pe-5 shadow-[var(--shadow-card)]" />
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Filter className="h-4 w-4 text-accent" /> {list.length} {list.length === 1 ? "producer" : "producers"}
          </div>
        </div>

        <div className="scrollbar-none -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0" role="group" aria-label="Producer categories">
          {[{ key: "all", label: copy["allLabel"] || "All" }, ...types].map((t) => (
            <button key={t.key} type="button" aria-pressed={type === t.key} onClick={() => setType(t.key)} className="chip">
              {t.label}
            </button>
          ))}
        </div>

        {list.length ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((p) => (
              <ProducerCard key={p.id} producer={p} />
            ))}
          </div>
        ) : (
          <div className="mt-10">
            <EmptyState icon={<Search className="h-6 w-6" />} title="No producers found" text="Try another name, product or location, or reset the filters.">
              <button type="button" className="link-underline text-sm" onClick={() => { setQuery(""); setType("all"); }}>
                Reset directory
              </button>
            </EmptyState>
          </div>
        )}
      </section>
    </Page>
  );
}
