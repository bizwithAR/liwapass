import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CalendarDays, ChevronRight, Hand, Leaf, MapPin } from "lucide-react";
import { Page, ProducerCard } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { DemoBadge, SectionHeading } from "@/components/ui/bits";
import { Reveal } from "@/components/ui/Reveal";
import { SafeImage } from "@/components/ui/SafeImage";
import { Icon } from "@/components/icons";
import { useConfig } from "@/config/store";
import type { SiteConfig } from "@/config/types";
import { useScroll } from "@/components/Runtime";
import { usePublishedProducers } from "@/lib/selectors";

function CinematicHero({ home, site }: { home: SiteConfig["home"]; site: SiteConfig["site"] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const hero = home.hero;
  const videoUrl = (hero.videoUrl || "").trim();
  const poster = (hero.posterImage || "").trim();
  const posterCss = poster ? `url("${poster.replace(/"/g, "%22")}")` : undefined;
  const word = hero.word || "";
  const wordHasDot = word.endsWith(".");
  const wordText = wordHasDot ? word.slice(0, -1) : word;
  const kickerParts = [site.region || "LIWA, UAE", hero.kicker].filter(Boolean);

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current; // may be null when the admin clears the video link
    if (!section) return;

    let raf = 0;
    let active = true;

    const update = () => {
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / travel));
      const phase = (start: number, end: number) => Math.max(0, Math.min(1, (progress - start) / (end - start)));
      const meta = phase(0.02, 0.16) * (1 - phase(0.42, 0.68) * 0.8);
      section.style.setProperty("--hero-progress", progress.toFixed(4));
      section.style.setProperty("--hero-kicker", phase(0.03, 0.18).toFixed(4));
      section.style.setProperty("--hero-line", phase(0.08, 0.32).toFixed(4));
      section.style.setProperty("--hero-word", phase(0.16, 0.46).toFixed(4));
      section.style.setProperty("--hero-description", phase(0.42, 0.62).toFixed(4));
      section.style.setProperty("--hero-search", phase(0.58, 0.78).toFixed(4));
      section.style.setProperty("--hero-meta", meta.toFixed(4));
      section.style.setProperty("--hero-transition", phase(0.72, 0.98).toFixed(4));

      if (video && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
        const target = Math.min(Math.max(0, progress * video.duration), Math.max(0, video.duration - 0.04));
        if (Math.abs(video.currentTime - target) > 0.035) video.currentTime = target;
      }
    };

    const tick = () => {
      update();
      if (active) raf = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        active = Boolean(entry?.isIntersecting);
        if (active && !raf) raf = requestAnimationFrame(tick);
      },
      { rootMargin: "100% 0px 100% 0px" },
    );

    const onResize = () => update();
    observer.observe(section);
    video?.addEventListener("loadedmetadata", update);
    window.addEventListener("resize", onResize, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      video?.removeEventListener("loadedmetadata", update);
      window.removeEventListener("resize", onResize);
    };
  }, [videoUrl]);

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <section ref={sectionRef} className={`cinematic-hero ${videoReady ? "is-ready" : ""}`} aria-labelledby="cinematic-hero-title">
      <div className="cinematic-hero__sticky">
        <div className="cinematic-hero__poster" aria-hidden="true" style={posterCss ? { backgroundImage: posterCss } : undefined} />
        {videoUrl ? (
          <video
            key={videoUrl}
            ref={videoRef}
            className="cinematic-hero__video"
            src={videoUrl}
            poster={poster || undefined}
            preload="auto"
            muted
            playsInline
            aria-hidden="true"
            onLoadedData={() => setVideoReady(true)}
          />
        ) : null}
        <div className="cinematic-hero__scrim" aria-hidden="true" />
        <div className="cinematic-hero__transition" aria-hidden="true">
          <svg className="cinematic-hero__contours" viewBox="0 0 1600 900" preserveAspectRatio="none">
            <path d="M-80 720 C210 520 420 570 610 720 C780 854 965 820 1135 650 C1290 494 1460 478 1680 620" />
            <path d="M-100 790 C180 585 410 635 605 778 C780 906 970 872 1160 700 C1325 550 1480 542 1700 682" />
            <path d="M-110 850 C190 662 388 706 575 836 C760 965 980 920 1194 748 C1364 612 1518 612 1710 740" />
            <path d="M240 100 C470 210 620 204 790 110 C974 8 1170 28 1390 170" />
          </svg>
        </div>

        <div className="cinematic-hero__frame">
          <div className="cinematic-hero__copy">
            <p className="cinematic-hero__eyebrow">
              {kickerParts.map((part, i) => (
                <span key={i} style={{ display: "contents" }}>
                  {i > 0 ? <span aria-hidden="true">/</span> : null}
                  {part}
                </span>
              ))}
            </p>
            <h1 id="cinematic-hero-title" className="cinematic-hero__title">
              {hero.line ? <span className="cinematic-hero__title-line">{hero.line}</span> : null}
              {word ? <span className="cinematic-hero__title-word">{wordText}{wordHasDot ? <span aria-hidden="true">.</span> : null}</span> : null}
            </h1>
            {hero.text ? <p className="cinematic-hero__description">{hero.text}</p> : null}
            <form className="cinematic-hero__search" onSubmit={submit} role="search">
              <label className="sr-only" htmlFor="cinematic-hero-search">{hero.searchPlaceholder}</label>
              <input
                id="cinematic-hero-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={hero.searchPlaceholder}
                className="field pill-input"
              />
              <Button type="submit" pill className="cinematic-hero__search-button">{hero.searchButton || "Search"}</Button>
            </form>
          </div>

          <div className="cinematic-hero__meta" aria-hidden="true">
            {hero.metaLeft ? <span>{hero.metaLeft}</span> : null}
            {hero.metaLeft && hero.metaRight ? <span className="cinematic-hero__meta-rule" /> : null}
            {hero.metaRight ? <span>{hero.metaRight}</span> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroIntroduction({ intro }: { intro: SiteConfig["home"]["intro"] }) {
  return (
    <section className="hero-introduction" aria-labelledby="hero-introduction-title">
      <div className="hero-introduction__contours" aria-hidden="true">
        <svg viewBox="0 0 1600 520" preserveAspectRatio="none">
          <path d="M-80 370 C210 170 420 220 610 370 C780 504 965 470 1135 300 C1290 144 1460 128 1680 270" />
          <path d="M-100 440 C180 235 410 285 605 428 C780 556 970 522 1160 350 C1325 200 1480 192 1700 332" />
          <path d="M-110 500 C190 312 388 356 575 486 C760 615 980 570 1194 398 C1364 262 1518 262 1710 390" />
        </svg>
      </div>
      <div className="hero-introduction__inner">
        <Reveal className="hero-introduction__content">
          {intro.eyebrow ? <p className="hero-introduction__eyebrow">{intro.eyebrow}</p> : null}
          {intro.title ? <h2 id="hero-introduction-title">{intro.title}</h2> : null}
          {intro.text ? <p className="hero-introduction__text">{intro.text}</p> : null}
          {intro.linkLabel ? (
            <Link to={intro.linkPath || "/experiences"} className="hero-introduction__link">
              {intro.linkLabel} <span aria-hidden="true">→</span>
            </Link>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}

function DestinationCard({ producer, variant }: { producer: SiteConfig["producers"][number]; variant: "featured" | "secondary" | "wide" }) {
  return (
    <Link to={`/producers/${producer.slug}`} className={`destination-card destination-card--${variant} group`}>
      <SafeImage src={producer.image} alt={producer.name} tone={producer.tone} quiet className="destination-card__image" />
      <div className="destination-card__shade" aria-hidden="true" />
      <div className="destination-card__content">
        <DemoBadge className="destination-card__badge" />
        <div className="destination-card__bottom">
          <div>
            <p className="destination-card__location"><MapPin className="h-3.5 w-3.5" /> {producer.location}</p>
            <h3>{producer.name}</h3>
            <p className="destination-card__description">{producer.description}</p>
          </div>
          <span className="destination-card__arrow" aria-hidden="true"><ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" /></span>
        </div>
      </div>
    </Link>
  );
}

function DestinationsShowcase({ producers, copy }: { producers: SiteConfig["producers"]; copy: SiteConfig["home"]["destinations"] }) {
  const destinations = producers.slice(0, 4);
  if (destinations.length === 0) return null;
  const [featured, secondaryOne, secondaryTwo, wide] = destinations;

  return (
    <section className="destinations-showcase" aria-labelledby="destinations-title">
      <div className="destinations-showcase__inner">
        <Reveal className="destinations-showcase__heading">
          {copy.eyebrow ? <p className="destinations-showcase__eyebrow">{copy.eyebrow}</p> : null}
          {copy.title ? <h2 id="destinations-title">{copy.title}</h2> : null}
        </Reveal>
        <Reveal className="destinations-grid">
          <DestinationCard producer={featured} variant="featured" />
          {secondaryOne ? <DestinationCard producer={secondaryOne} variant="secondary" /> : null}
          {secondaryTwo ? <DestinationCard producer={secondaryTwo} variant="secondary" /> : null}
          {wide ? <DestinationCard producer={wide} variant="wide" /> : null}
        </Reveal>
      </div>
    </section>
  );
}

function MapTeaser({ producers, copy }: { producers: SiteConfig["producers"]; copy: SiteConfig["home"]["mapTeaser"] }) {
  const located = producers.filter((producer) => producer.lat != null && producer.lng != null);
  const src = useMemo(() => {
    if (!located.length) return "";
    const lats = located.map((producer) => producer.lat as number);
    const lngs = located.map((producer) => producer.lng as number);
    const pad = 0.15;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(...lngs) - pad},${Math.min(...lats) - pad},${Math.max(...lngs) + pad},${Math.max(...lats) + pad}&layer=mapnik`;
  }, [located]);

  return (
    <section className="map-teaser" aria-labelledby="map-teaser-title">
      <div className="map-teaser__inner">
        <Reveal className="map-teaser__copy">
          {copy.eyebrow ? <p className="map-teaser__eyebrow">{copy.eyebrow}</p> : null}
          {copy.title ? <h2 id="map-teaser-title">{copy.title}</h2> : null}
          {copy.text ? <p>{copy.text}</p> : null}
          {copy.linkLabel ? <Link to="/map" className="map-teaser__link">{copy.linkLabel} <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" /></Link> : null}
        </Reveal>
        <Reveal className="map-teaser__visual">
          {src ? <iframe title="Liwa Pass map preview" src={src} loading="lazy" tabIndex={-1} aria-hidden="true" /> : <div className="map-teaser__empty">{copy.emptyText}</div>}
          <Link to="/map" className="map-teaser__overlay" aria-label="Open the Liwa Pass exploration map">
            <span><MapPin className="h-4 w-4" /> {copy.overlayLabel || "Explore the map"}</span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  const config = useConfig();
  const { home, site, categories, experiences } = config;
  const producers = usePublishedProducers();
  const { scrollTo } = useScroll();

  const max = parseInt(home.producers.maxItems || "0", 10);
  const shown = useMemo(() => (max > 0 ? producers.slice(0, max) : producers), [producers, max]);
  const chips = categories.filter((c) => c.showOnHome);
  const xp = experiences.filter((e) => e.published);

  return (
    <Page>
      <CinematicHero home={home} site={site} />
      {home.sections.intro ? <HeroIntroduction intro={home.intro} /> : null}
      {home.sections.destinations ? <DestinationsShowcase producers={producers} copy={home.destinations} /> : null}
      {home.sections.mapTeaser ? <MapTeaser producers={producers} copy={home.mapTeaser} /> : null}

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
