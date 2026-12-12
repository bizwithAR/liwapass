import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CalendarDays, ChevronRight, Hand, Leaf, MapPin, Search, Sparkles } from "lucide-react";
import { Page, ProducerCard } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { DemoBadge, SectionHeading } from "@/components/ui/bits";
import { Reveal } from "@/components/ui/Reveal";
import { SafeImage } from "@/components/ui/SafeImage";
import { Icon } from "@/components/icons";
import { useConfig } from "@/config/store";
import { useScroll } from "@/components/Runtime";
import { usePublishedProducers } from "@/lib/selectors";

export default function Home() {
  const config = useConfig();
  const { home, site, categories, experiences } = config;
  const producers = usePublishedProducers();
  const navigate = useNavigate();
  const { scrollTo } = useScroll();
  const [q, setQ] = useState("");

  const max = parseInt(home.producers.maxItems || "0", 10);
  const shown = useMemo(() => (max > 0 ? producers.slice(0, max) : producers), [producers, max]);
  const chips = categories.filter((c) => c.showOnHome);
  const xp = experiences.filter((e) => e.published);

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <Page>
      <section id="top" className="mx-auto max-w-7xl px-5 pb-12 pt-8 sm:px-8 sm:pt-14 lg:px-10 lg:pb-20 lg:pt-16">
        <div className="grid items-end gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
          <div className="max-w-2xl">
            {home.hero.badge ? (
              <div className="hero-rise mb-6 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-secondary px-3 py-1.5 text-xs font-bold text-primary" style={{ ["--i" as string]: 0 }}>
                <Sparkles className="h-3.5 w-3.5 text-accent" fill="currentColor" />
                {home.hero.badge}
              </div>
            ) : null}
            <h1 className="display hero-rise max-w-xl text-[2.9rem] sm:text-6xl lg:text-7xl" style={{ ["--i" as string]: 1 }}>
              {home.hero.titleStart} <span className="accent-serif">{home.hero.titleAccent}</span>
            </h1>
            <p className="hero-rise mt-6 max-w-lg text-lg leading-8 text-muted-foreground sm:text-xl" style={{ ["--i" as string]: 2 }}>
              {home.hero.text}
            </p>
            <form className="hero-rise relative mt-8 max-w-xl" onSubmit={submit} role="search" style={{ ["--i" as string]: 3 }}>
              <Search className="pointer-events-none absolute start-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={home.hero.searchPlaceholder}
                aria-label={home.hero.searchPlaceholder}
                className="field pill-input h-14 ps-12 pe-16 shadow-[var(--shadow-card)]"
              />
              <Button type="submit" size="icon" pill className="absolute end-1.5 top-1.5" aria-label="Search" style={{ minHeight: "2.75rem" }}>
                <ChevronRight className="rtl:rotate-180" />
              </Button>
            </form>
            {site.region ? (
              <div className="hero-rise mt-4 flex items-center gap-2 text-xs text-muted-foreground" style={{ ["--i" as string]: 4 }}>
                <MapPin className="h-3.5 w-3.5 text-accent" />
                <span>{site.region}</span>
              </div>
            ) : null}
          </div>

          <div className="hero-rise relative min-h-[360px] overflow-hidden rounded-[var(--radius-hero)] bg-primary p-6 text-primary-foreground shadow-[var(--shadow-modal)] sm:min-h-[430px] sm:p-8" style={{ ["--i" as string]: 2 }}>
            <SafeImage quiet
              src={home.featured.image || home.hero.image}
              alt=""
              loading="eager"
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover opacity-65 mix-blend-luminosity"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-transparent" />
            <div className="relative flex h-full min-h-[310px] flex-col justify-between sm:min-h-[365px]">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-white/25 bg-black/20 px-3 py-1 text-[0.7rem] font-bold text-white backdrop-blur-sm">{home.featured.label}</span>
                <span className="metal-surface flex h-10 w-10 items-center justify-center rounded-full">
                  <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" />
                </span>
              </div>
              <div>
                {home.featured.counter ? <p className="mb-3 text-xs font-bold text-accent">{home.featured.counter}</p> : null}
                <h2 className="max-w-sm text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-4xl">{home.featured.title}</h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-primary-foreground/80">{home.featured.text}</p>
                {home.featured.ctaLabel ? (
                  <Button to={home.featured.ctaLink || "/"} pill className="mt-6">
                    {home.featured.ctaLabel} <ChevronRight className="rtl:rotate-180" />
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {home.sections.categories && chips.length > 0 ? (
        <section className="border-y border-border/80 bg-card/50" aria-labelledby="cat-h">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
            <div>
              <p className="eyebrow">{home.categoriesStrip.eyebrow}</p>
              <h2 id="cat-h" className="mt-1 text-lg font-semibold text-primary">
                {home.categoriesStrip.title}
              </h2>
            </div>
            <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 lg:justify-end">
              {chips.map((c) => (
                <Link key={c.id} to={`/categories/${c.slug}`} className="chip flex items-center gap-2 no-underline">
                  <Icon name={c.icon} className="h-4 w-4 text-accent" />
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {home.sections.producers ? (
        <section id="producers" className="mx-auto max-w-7xl scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24" aria-labelledby="prod-h">
          <Reveal className="flex items-end justify-between gap-6">
            <SectionHeading eyebrow={home.producers.eyebrow} title={home.producers.title} />
            <span className="hidden items-center gap-1.5 text-xs font-semibold text-muted-foreground sm:flex">
              <Leaf className="h-4 w-4 text-success" /> {home.producers.note}
            </span>
          </Reveal>
          <Reveal className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => (
              <ProducerCard key={p.id} producer={p} />
            ))}
          </Reveal>
          {home.producers.linkLabel ? (
            <div className="mt-8 flex justify-center">
              <Button to="/producers" variant="outline" pill>
                {home.producers.linkLabel} <ChevronRight className="rtl:rotate-180" />
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {home.sections.experiences && xp.length > 0 ? (
        <section id="experiences" className="bg-secondary/60" aria-labelledby="exp-h">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
            <Reveal className="flex items-end justify-between gap-6">
              <SectionHeading eyebrow={home.experiences.eyebrow} title={home.experiences.title} />
              {home.sections.seasonal && home.experiences.linkLabel ? (
                <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => scrollTo("#seasonal")}>
                  {home.experiences.linkLabel} <ChevronRight className="rtl:rotate-180" />
                </Button>
              ) : null}
            </Reveal>
            <Reveal className="mt-8 grid gap-5 lg:grid-cols-2">
              {xp.map((x) => (
                <Link key={x.id} to="/experiences" className="group relative block min-h-[280px] overflow-hidden rounded-[var(--radius-4)] bg-primary text-primary-foreground no-underline shadow-[var(--shadow-card)]">
                  <SafeImage quiet src={x.image} className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/45 to-transparent" />
                  <div className="relative flex min-h-[280px] flex-col justify-end p-6 sm:p-8">
                    <span className="metal-surface mb-10 flex h-11 w-11 items-center justify-center rounded-full">
                      <Icon name={x.icon} className="h-5 w-5" />
                    </span>
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <DemoBadge className="mb-3 !bg-white/15 !text-white backdrop-blur-sm" />
                        <h3 className="text-2xl font-semibold tracking-[-0.03em]">{x.title}</h3>
                        <p className="mt-2 max-w-md text-sm leading-6 text-primary-foreground/80">{x.detail}</p>
                      </div>
                      <span className="mb-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-accent-foreground">
                        <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </Reveal>
          </div>
        </section>
      ) : null}

      {home.sections.seasonal ? (
        <section id="seasonal" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-24" aria-labelledby="season-h">
          <Reveal className="overflow-hidden rounded-[var(--radius-hero)] border border-accent/30 bg-highlight p-6 text-highlight-foreground sm:p-10 lg:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
              <div className="relative min-h-[220px] overflow-hidden rounded-[var(--radius-5)] bg-primary">
                <SafeImage quiet src={home.seasonal.image} className="absolute inset-0 h-full w-full object-cover opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/70" />
                <div className="absolute bottom-4 start-4 flex items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
                  <CalendarDays className="h-3.5 w-3.5 text-accent" /> {home.seasonal.badge}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-accent2">
                  <Hand className="h-4 w-4" /> {home.seasonal.eyebrow}
                </div>
                <h2 id="season-h" className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-4xl">
                  {home.seasonal.title}
                </h2>
                <p className="mt-4 max-w-xl text-base leading-7 opacity-80">{home.seasonal.text}</p>
                {home.seasonal.linkLabel ? (
                  <div className="mt-7">
                    <Button to={home.seasonal.linkPath || "/producers"} pill>
                      {home.seasonal.linkLabel} <ArrowUpRight className="rtl:-scale-x-100" />
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </Reveal>
        </section>
      ) : null}
    </Page>
  );
}
