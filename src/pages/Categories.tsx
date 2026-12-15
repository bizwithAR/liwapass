import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, Footprints, MapPin, Search as SearchIcon } from "lucide-react";
import { BackLink, Page, ProducerCard } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { PartnerBusinessCard } from "@/components/PartnerBusinessCard";
import { DemoBadge, EmptyState } from "@/components/ui/bits";
import { SafeImage } from "@/components/ui/SafeImage";
import { useConfig } from "@/config/store";
import { categoryImage, matchesQuery, producersForCategory, usePublishedProducers } from "@/lib/selectors";
import { cn } from "@/lib/utils";
import { businessLocation, businessTypeKey, excludeProducerNameDuplicates, refreshPublicBusinesses, usePublicBusinesses } from "@/lib/publicBusinesses";

export function CategoriesIndex() {
  const { categories, pages, types } = useConfig();
  const copy = pages["categories"]!;
  const producers = usePublishedProducers();
  const businessFeed = usePublicBusinesses();
  const generalBusinesses = businessFeed.businesses.filter((business) => !businessTypeKey(business.category, types));
  return (
    <Page title="Categories">
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pb-24">
        <div className="max-w-3xl">
          <p className="eyebrow">{copy["eyebrow"]}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">{copy["text"]}</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <Link key={c.id} to={`/categories/${c.slug}`} className={cn("group block overflow-hidden rounded-[var(--radius-4)] border border-border bg-card no-underline shadow-[var(--shadow-card)] lift", i === 0 && "md:col-span-2")}>
              <div className={cn("relative overflow-hidden", i === 0 ? "h-72" : "h-56")}>
                <SafeImage src={categoryImage(c, producers)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white">
                  <div>
                    <DemoBadge />
                    <p className="mt-3 text-xs font-bold text-white/80">{c.eyebrow}</p>
                    <h2 className="mt-1 text-2xl font-semibold">{c.name}</h2>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card/90 text-primary"><ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" /></span>
                </div>
              </div>
              <div className="p-5">
                <p className="text-sm leading-6 text-muted-foreground">{c.description}</p>
                <div className="mt-5 grid gap-3 border-t border-border pt-4 text-xs font-semibold text-primary sm:grid-cols-2">
                  {c.trailNote ? <span className="flex items-center gap-2"><Footprints className="h-4 w-4 text-accent" />{c.trailNote}</span> : null}
                  {c.eventNote ? <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-accent" />{c.eventNote}</span> : null}
                </div>
              </div>
            </Link>
          ))}
        </div>
        {generalBusinesses.length || businessFeed.status === "loading" || businessFeed.status === "error" ? (
          <section className="mt-14" aria-labelledby="general-businesses-heading">
            <p className="eyebrow">Local businesses</p><h2 id="general-businesses-heading" className="mt-2 text-2xl font-semibold text-primary">More local businesses</h2>
            {businessFeed.status === "loading" && !businessFeed.businesses.length ? <p className="mt-4 text-sm text-muted-foreground">Loading local businesses…</p> : null}
            {businessFeed.status === "error" ? <p role="status" className="mt-4 text-sm text-muted-foreground">Local business listings are unavailable. <button type="button" className="link-underline" onClick={() => void refreshPublicBusinesses(true)}>Try again</button></p> : null}
            {generalBusinesses.length ? <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{generalBusinesses.map((business) => <PartnerBusinessCard key={business.id} business={business} />)}</div> : null}
          </section>
        ) : null}
      </section>
    </Page>
  );
}

export function CategoryDetail() {
  const { slug } = useParams();
  const [sp] = useSearchParams();
  const { categories, types } = useConfig();
  const all = usePublishedProducers();
  const businessFeed = usePublicBusinesses();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"featured" | "name" | "location">("featured");

  // Legacy links: /categories/info?category=slug
  if (slug === "info" && sp.get("category")) return <Navigate to={`/categories/${sp.get("category")}`} replace />;

  const category = categories.find((c) => c.slug === slug);

  const producers = useMemo(() => {
    if (!category) return [];
    const base = producersForCategory(category, all).filter((p) => matchesQuery(query, p.name, p.description, p.location, ...p.products.map((x) => `${x.name} ${x.description}`)));
    return [...base].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "location" ? a.location.localeCompare(b.location) : 0));
  }, [category, all, query, sort]);
  const partners = useMemo(() => {
    if (!category) return [];
    return excludeProducerNameDuplicates(businessFeed.businesses, all.map((producer) => producer.name)).filter((business) => {
      const typeKey = businessTypeKey(business.category, types);
      return Boolean(typeKey && category.typeKeys.includes(typeKey))
        && matchesQuery(query, business.name, business.category ?? "", business.short_description ?? "", business.description ?? "", businessLocation(business));
    });
  }, [category, businessFeed.businesses, all, types, query]);

  if (!category) {
    return (
      <Page title="Category not found">
        <section className="mx-auto max-w-2xl px-5 pb-24 pt-12 text-center sm:px-8">
          <h1 className="text-4xl font-semibold tracking-[-0.04em] text-primary">That category does not exist.</h1>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">Choose one of the available categories to continue exploring.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {categories.map((c) => (
              <Link key={c.id} to={`/categories/${c.slug}`} className="chip no-underline">{c.name}</Link>
            ))}
          </div>
        </section>
      </Page>
    );
  }

  const products = producers.flatMap((p) => p.products.map((x) => ({ ...x, producer: p })));

  return (
    <Page title={category.name}>
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pb-24">
        <BackLink to="/categories">All categories</BackLink>
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <p className="eyebrow">{category.eyebrow}</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{category.name}</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">{category.description}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {category.trailNote ? (
              <div className="card-surface p-4"><Footprints className="h-5 w-5 text-accent" /><p className="mt-3 text-xs font-bold text-accent2">Trail note</p><p className="mt-1 text-sm font-semibold text-primary">{category.trailNote}</p></div>
            ) : null}
            {category.eventNote ? (
              <div className="card-surface p-4"><CalendarDays className="h-5 w-5 text-accent" /><p className="mt-3 text-xs font-bold text-accent2">Event note</p><p className="mt-1 text-sm font-semibold text-primary">{category.eventNote}</p></div>
            ) : null}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-y border-border py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <SearchIcon className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${category.name.toLowerCase()}`} aria-label={`Search ${category.name}`} className="field pill-input ps-11" />
          </div>
          <label className="flex items-center gap-3 text-xs font-semibold text-muted-foreground">
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="field pill-input !w-auto !min-h-10 px-4 text-xs font-bold">
              <option value="featured">Featured</option>
              <option value="name">Name</option>
              <option value="location">Location</option>
            </select>
          </label>
        </div>

        <div className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold text-primary">Matching producers</h2>
            <span className="text-xs font-semibold text-muted-foreground">{producers.length} found</span>
          </div>
          {producers.length ? (
            <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{producers.map((p) => <ProducerCard key={p.id} producer={p} />)}</div>
          ) : (
            <div className="mt-5"><EmptyState icon={<MapPin className="h-6 w-6" />} title="No matching producers" text="Try a different search term." /></div>
          )}
        </div>

        {partners.length || businessFeed.status === "loading" || businessFeed.status === "error" ? (
          <section className="mt-12" aria-labelledby="category-partners-heading">
            <div className="flex items-end justify-between gap-4"><div><p className="eyebrow">Local businesses</p><h2 id="category-partners-heading" className="mt-2 text-2xl font-semibold text-primary">Liwa Pass partners</h2></div><span className="text-xs font-semibold text-muted-foreground">{partners.length} found</span></div>
            {businessFeed.status === "loading" && !businessFeed.businesses.length ? <p className="mt-4 text-sm text-muted-foreground">Loading local businesses…</p> : null}
            {businessFeed.status === "error" ? <p role="status" className="mt-4 text-sm text-muted-foreground">Partner listings are unavailable. <button type="button" className="link-underline" onClick={() => void refreshPublicBusinesses(true)}>Try again</button></p> : null}
            {partners.length ? <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{partners.map((business) => <PartnerBusinessCard key={business.id} business={business} />)}</div> : null}
          </section>
        ) : null}

        <div className="mt-14">
          <h2 className="text-2xl font-semibold text-primary">Available products</h2>
          {products.length ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((x) => (
                <Link key={`${x.producer.id}-${x.id}`} to={`/producers/${x.producer.slug}`} className="group block overflow-hidden rounded-[var(--radius-3)] border border-border bg-card no-underline shadow-[var(--shadow-card)] lift">
                  <div className="h-40 overflow-hidden bg-secondary"><SafeImage src={x.image} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /></div>
                  <div className="p-4">
                    <p className="text-xs font-bold text-accent2">{x.producer.name}</p>
                    <h3 className="mt-1.5 font-semibold text-primary">{x.name}</h3>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">{x.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-[var(--radius-3)] border border-dashed border-input px-5 py-8 text-sm text-muted-foreground">No products are listed for this category yet. Explore its producer experiences instead.</p>
          )}
        </div>
        <div className="mt-12"><Button to="/producers" variant="outline" pill>Browse all producers</Button></div>
      </section>
    </Page>
  );
}
