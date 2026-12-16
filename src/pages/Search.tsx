import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Filter, MapPin, Search as SearchIcon, X } from "lucide-react";
import { BackLink, Page } from "@/components/Page";
import { Badge, EmptyState } from "@/components/ui/bits";
import { SafeImage } from "@/components/ui/SafeImage";
import { useConfig } from "@/config/store";
import { matchesQuery, typeLabel, usePublishedProducers } from "@/lib/selectors";
import { businessLocation, businessTypeKey, excludeProducerNameDuplicates, refreshPublicBusinesses, usePublicBusinesses } from "@/lib/publicBusinesses";
import { SavedDiscoveryButton } from "@/components/SavedDiscoveryButton";

type Result = { id: string; kind: "producer" | "product" | "business"; title: string; category: string; description: string; location: string; image: string; slug: string; producerName: string; tone: string; saveType: "destination" | "business" | null; saveId: string };

export default function SearchPage() {
  const config = useConfig();
  const copy = config.pages["search"]!;
  const producers = usePublishedProducers();
  const businessFeed = usePublicBusinesses();
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const q = sp.get("q") ?? "";
  const [query, setQuery] = useState(q);
  const [filter, setFilter] = useState("all");
  useEffect(() => setQuery(q), [q]);

  const results = useMemo(() => {
    const cat = config.categories.find((c) => c.id === filter);
    const inCat = (typeKey: string) => !cat || cat.typeKeys.includes(typeKey);
    const out: Result[] = [];
    for (const p of producers) {
      if (!inCat(p.typeKey)) continue;
      if (matchesQuery(query, p.name, typeLabel(config, p.typeKey), p.description, p.location))
        out.push({ id: `p-${p.id}`, kind: "producer", title: p.name, category: typeLabel(config, p.typeKey), description: p.description, location: p.location, image: p.image, slug: p.slug, producerName: p.name, tone: p.tone, saveType: "destination", saveId: p.id });
      for (const x of p.products)
        if (matchesQuery(query, x.name, x.description, p.name, p.location))
          out.push({ id: `x-${p.id}-${x.id}`, kind: "product", title: x.name, category: typeLabel(config, p.typeKey), description: x.description, location: p.location, image: x.image, slug: p.slug, producerName: p.name, tone: p.tone, saveType: null, saveId: "" });
    }
    for (const business of excludeProducerNameDuplicates(businessFeed.businesses, producers.map((producer) => producer.name))) {
      const typeKey = businessTypeKey(business.category, config.types);
      if (cat && (!typeKey || !cat.typeKeys.includes(typeKey))) continue;
      const location = businessLocation(business);
      const description = business.short_description || business.description || "";
      if (matchesQuery(query, business.name, business.category ?? "", description, location)) {
        out.push({ id: `b-${business.id}`, kind: "business", title: business.name, category: business.category || "Local business", description, location, image: business.cover_image_url || business.logo_url || "", slug: business.id, producerName: "", tone: "", saveType: "business", saveId: business.id });
      }
    }
    return out;
  }, [producers, businessFeed.businesses, query, filter, config]);

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`, { replace: true });
  }
  function reset() {
    setQuery("");
    setFilter("all");
    navigate("/search", { replace: true });
  }

  return (
    <Page title="Search">
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pb-24">
        <BackLink to="/">Back to Explore</BackLink>
        <div className="max-w-3xl">
          <p className="eyebrow">{copy["eyebrow"]}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">{copy["text"]}</p>
        </div>
        <form onSubmit={submit} role="search" className="relative mt-9 max-w-2xl">
          <SearchIcon className="pointer-events-none absolute start-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={copy["placeholder"]} aria-label="Search" className="field pill-input h-14 ps-12 pe-12 shadow-[var(--shadow-card)]" />
          {query ? (
            <button type="button" onClick={reset} aria-label="Clear search" className="absolute end-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"><X className="h-4 w-4" /></button>
          ) : null}
        </form>

        <div className="scrollbar-none -mx-5 mt-6 flex items-center gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
          <Filter className="h-4 w-4 shrink-0 text-accent" />
          {[{ id: "all", name: "All" }, ...config.categories].map((c) => (
            <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => setFilter(c.id)} className="chip">{c.name}</button>
          ))}
        </div>

        <p className="mt-8 text-sm text-muted-foreground">
          <strong className="text-primary">{results.length}</strong> {results.length === 1 ? "result" : "results"}
          {query ? <> for <strong className="text-primary">“{query}”</strong></> : null}
        </p>
        {businessFeed.error ? <p role="status" className="mt-2 text-xs text-muted-foreground">Partner listings are temporarily unavailable. <button type="button" className="link-underline" onClick={() => void refreshPublicBusinesses(true)}>Retry</button></p> : null}

        {results.length ? (
          <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {results.map((r) => (
              <article key={r.id} className="group relative overflow-hidden rounded-[var(--radius-4)] border border-border bg-card shadow-[var(--shadow-card)] lift">
                <div className="relative h-48 overflow-hidden bg-secondary">
                  <SafeImage src={r.image} tone={r.tone} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div className="absolute start-4 top-4"><Badge variant={r.kind === "product" ? "soft" : "reward"}>{r.kind === "product" ? "Product" : r.kind === "business" ? "Local business" : "Producer"}</Badge></div>
                  {r.saveType ? <div className="absolute end-4 top-4 z-20"><SavedDiscoveryButton type={r.saveType} itemId={r.saveId} name={r.title} /></div> : null}
                </div>
                <div className="p-5">
                  <p className="text-xs font-bold text-accent2">{r.category}</p>
                  <h2 className="mt-1.5 text-xl font-semibold text-primary">
                          <Link to={r.kind === "business" ? `/businesses/${r.slug}` : `/producers/${r.slug}`} className="no-underline after:absolute after:inset-0 after:content-['']">{r.title}</Link>
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{r.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-accent" />{r.location}</span>
                    <span className="flex items-center gap-1 font-bold text-primary">{r.kind === "product" ? r.producerName : "View profile"} <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" /></span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState icon={<SearchIcon className="h-6 w-6" />} title="Nothing matched this search" text="Try a broader word, another location or reset the filters.">
              <button type="button" onClick={reset} className="link-underline text-sm">Clear search and filters</button>
            </EmptyState>
          </div>
        )}
      </section>
    </Page>
  );
}
