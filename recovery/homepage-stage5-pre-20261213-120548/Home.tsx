import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CalendarDays, ChevronRight, Compass, Hand, Leaf, MapPin, QrCode, Ticket } from "lucide-react";
import { Page, ProducerCard } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { DemoBadge, SectionHeading } from "@/components/ui/bits";
import { Reveal } from "@/components/ui/Reveal";
import { SafeImage } from "@/components/ui/SafeImage";
import { Icon } from "@/components/icons";
import { useConfig } from "@/config/store";
import type { SiteConfig } from "@/config/types";
import { usePublishedProducers } from "@/lib/selectors";
import { pointsTotal, readCheckIns } from "@/lib/checkins";

function CinematicHero({ home, site }: { home: SiteConfig["home"]; site: SiteConfig["site"] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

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

      if (video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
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
    video.addEventListener("loadedmetadata", update);
    window.addEventListener("resize", onResize, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      video.removeEventListener("loadedmetadata", update);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <section ref={sectionRef} className={`cinematic-hero ${videoReady ? "is-ready" : ""}`} aria-labelledby="cinematic-hero-title">
      <div className="cinematic-hero__sticky">
        <div className="cinematic-hero__poster" aria-hidden="true" />
        <video
          ref={videoRef}
          className="cinematic-hero__video"
          src="/media/liwa-pass-hero-generated.mp4"
          poster="/media/liwa-pass-hero-poster.svg"
          preload="auto"
          muted
          playsInline
          aria-hidden="true"
          onLoadedData={() => setVideoReady(true)}
        />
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
            <p className="cinematic-hero__eyebrow">{site.region || "LIWA, UAE"} <span aria-hidden="true">/</span> A LIVING LANDSCAPE</p>
            <h1 id="cinematic-hero-title" className="cinematic-hero__title">
              <span className="cinematic-hero__title-line">BEYOND THE</span>
              <span className="cinematic-hero__title-word">KNOWN<span aria-hidden="true">.</span></span>
            </h1>
            <p className="cinematic-hero__description">{home.hero.text}</p>
            <form className="cinematic-hero__search" onSubmit={submit} role="search">
              <label className="sr-only" htmlFor="cinematic-hero-search">{home.hero.searchPlaceholder}</label>
              <input
                id="cinematic-hero-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={home.hero.searchPlaceholder}
                className="field pill-input"
              />
              <Button type="submit" pill className="cinematic-hero__search-button">Explore</Button>
            </form>
          </div>

          <div className="cinematic-hero__meta" aria-hidden="true">
            <span>{home.featured.label || "LIWA PASS"}</span>
            <span className="cinematic-hero__meta-rule" />
            <span>SCROLL TO EXPLORE</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroIntroduction() {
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
          <p className="hero-introduction__eyebrow">WELCOME TO AL DHAFRA</p>
          <h2 id="hero-introduction-title">A different side of the UAE.</h2>
          <p className="hero-introduction__text">
            Liwa Pass helps you discover destinations, experiences, local places and quests across Al Dhafra—connecting the open landscape with the people and stories that make it worth exploring.
          </p>
          <Link to="/experiences" className="hero-introduction__link">
            Start exploring <span aria-hidden="true">→</span>
          </Link>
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

function DestinationsShowcase({ producers }: { producers: SiteConfig["producers"] }) {
  const destinations = producers.slice(0, 4);
  if (destinations.length === 0) return null;
  const [featured, secondaryOne, secondaryTwo, wide] = destinations;

  return (
    <section className="destinations-showcase" aria-labelledby="destinations-title">
      <div className="destinations-showcase__inner">
        <Reveal className="destinations-showcase__heading">
          <p className="destinations-showcase__eyebrow">FIND YOUR NEXT DISCOVERY</p>
          <h2 id="destinations-title">Places worth getting lost in.</h2>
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

function MapTeaser({ producers }: { producers: SiteConfig["producers"] }) {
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
          <p className="map-teaser__eyebrow">FOLLOW THE LANDSCAPE</p>
          <h2 id="map-teaser-title">Find your way through Al Dhafra.</h2>
          <p>See where the places, makers and experiences sit across the region, then choose your next stop.</p>
          <Link to="/map" className="map-teaser__link">Open the exploration map <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" /></Link>
        </Reveal>
        <Reveal className="map-teaser__visual">
          {src ? <iframe title="Liwa Pass map preview" src={src} loading="lazy" tabIndex={-1} aria-hidden="true" /> : <div className="map-teaser__empty">Map locations will appear here as they are added.</div>}
          <Link to="/map" className="map-teaser__overlay" aria-label="Open the Liwa Pass exploration map">
            <span><MapPin className="h-4 w-4" /> Explore the map</span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function StageFourJourney({ config, experiences, categories, producers }: { config: SiteConfig; experiences: SiteConfig["experiences"]; categories: SiteConfig["categories"]; producers: SiteConfig["producers"] }) {
  const published = experiences.filter((experience) => experience.published);
  const hosted = producers.flatMap((producer) => producer.experiences.map((experience) => ({ ...experience, producer })));
  const heritage = categories.find((category) => category.id === "heritage") || categories.find((category) => category.slug === "heritage");
  const heritageHost = producers.find((producer) => producer.typeKey === "experiences") || producers.find((producer) => producer.experiences.length > 0);
  const quests = categories.filter((category) => category.showOnHome && category.id !== heritage?.id).slice(0, 3);
  const [checkIns] = useState(readCheckIns);
  const total = pointsTotal(checkIns, config);
  const nextReward = [...config.rewards].sort((a, b) => a.points - b.points).find((reward) => reward.points > total);

  return (
    <>
      <section className="stage4-experiences" aria-labelledby="stage4-experiences-title">
        <div className="stage4-experiences__inner">
          <Reveal className="stage4-heading">
            <p className="stage4-eyebrow">MORE THAN A DESTINATION</p>
            <h2 id="stage4-experiences-title">Don&apos;t just visit. <em>Experience it.</em></h2>
            <p>Choose a slower way into the region through the experiences already gathered by Liwa Pass.</p>
          </Reveal>

          <div className="stage4-experience-layout">
            {published[0] ? (
              <Reveal className="stage4-experience-feature">
                <Link to="/experiences" className="stage4-image-card">
                  <SafeImage quiet src={published[0].image} alt={published[0].title} className="stage4-image-card__image" />
                  <span className="stage4-image-card__shade" aria-hidden="true" />
                  <span className="stage4-image-card__content"><span className="stage4-card-icon"><Icon name={published[0].icon} className="h-5 w-5" /></span><span className="stage4-card-kicker">FEATURED EXPERIENCE</span><strong>{published[0].title}</strong><span>{published[0].detail}</span></span>
                  <span className="stage4-card-arrow" aria-hidden="true"><ArrowUpRight /></span>
                </Link>
              </Reveal>
            ) : null}

            <div className="stage4-experience-support">
              {published.slice(1, 3).map((experience) => (
                <Reveal key={experience.id} className="stage4-support-card">
                  <Link to="/experiences" className="stage4-support-card__link"><SafeImage quiet src={experience.image} alt={experience.title} className="stage4-support-card__image" /><span className="stage4-support-card__shade" aria-hidden="true" /><span className="stage4-support-card__content"><span className="stage4-card-kicker">EXPERIENCE</span><strong>{experience.title}</strong><span>{experience.detail}</span></span></Link>
                </Reveal>
              ))}
              {hosted[0] ? (
                <Reveal className="stage4-hosted-note">
                  <p className="stage4-card-kicker">HOSTED LOCALLY</p>
                  <Link to={`/producers/${hosted[0].producer.slug}`}><strong>{hosted[0].title}</strong><span>{hosted[0].producer.name} · {hosted[0].producer.location}</span><ArrowUpRight /></Link>
                </Reveal>
              ) : null}
            </div>
          </div>

          <Reveal className="stage4-quests">
            <div className="stage4-quests__intro"><p className="stage4-eyebrow">QUESTS TO FOLLOW</p><h3>Let the landscape lead you.</h3><p>Follow a category into its existing places, stories and local paths.</p></div>
            <div className="stage4-quest-list">{quests.map((quest, index) => <Link key={quest.id} to={`/categories/${quest.slug}`} className="stage4-quest"><span>0{index + 1}</span><Icon name={quest.icon} className="h-5 w-5" /><span><strong>{quest.name}</strong><small>{quest.trailNote}</small></span><ArrowUpRight /></Link>)}</div>
          </Reveal>
        </div>
      </section>

      {heritage ? (
        <section className="stage4-heritage" aria-labelledby="stage4-heritage-title">
          <div className="stage4-heritage__inner">
            <Reveal className="stage4-heritage__visual">{heritageHost ? <SafeImage quiet src={heritageHost.image} alt={heritageHost.name} className="stage4-heritage__image" /> : null}<span className="stage4-heritage__stamp"><Compass /> {heritageHost?.location || heritage.name}</span></Reveal>
            <Reveal className="stage4-heritage__copy"><p className="stage4-eyebrow">ROOTED IN HERITAGE</p><h2 id="stage4-heritage-title">A land with <em>stories to tell.</em></h2><p>{heritage.description}</p>{heritageHost ? <p className="stage4-heritage__host">{heritageHost.story}</p> : null}<Link to={`/categories/${heritage.slug}`} className="stage4-text-link">Explore heritage <ArrowUpRight /></Link></Reveal>
          </div>
        </section>
      ) : null}

      <section className="stage4-pass" aria-labelledby="stage4-pass-title">
        <div className="stage4-pass__inner">
          <Reveal className="stage4-pass__copy"><p className="stage4-eyebrow">MY LIWA PASS</p><h2 id="stage4-pass-title">Every discovery becomes part of <em>your journey.</em></h2><p>Discover a destination or experience. Visit the location. Scan its available QR code. Collect your progress and view your discoveries in My Pass.</p><Link to="/pass" className="stage4-pass__cta"><Ticket /> Open My Pass <ArrowUpRight /></Link></Reveal>
          <Reveal className="stage4-pass__visual"><div className="stage4-pass-card"><div className="stage4-pass-card__top"><span><Ticket /> LIWA PASS</span><span>YOUR JOURNEY</span></div><div className="stage4-pass-card__points"><strong>{total}</strong><span>Liwa Points</span></div><div className="stage4-pass-card__progress"><span style={{ width: `${nextReward ? Math.min(100, Math.round((total / nextReward.points) * 100)) : 100}%` }} /></div><div className="stage4-pass-card__bottom"><span>{checkIns.length} discoveries recorded</span>{nextReward ? <span>{nextReward.points - total} to next reward</span> : <span>Journey in progress</span>}</div></div><div className="stage4-pass-steps"><span><b>01</b> Discover</span><span><b>02</b> Visit</span><span><b>03</b> Scan <QrCode /></span><span><b>04</b> Collect</span></div></Reveal>
        </div>
      </section>
    </>
  );
}

export default function Home() {
  const config = useConfig();
  const { home, site, categories, experiences } = config;
  const producers = usePublishedProducers();

  const max = parseInt(home.producers.maxItems || "0", 10);
  const shown = useMemo(() => (max > 0 ? producers.slice(0, max) : producers), [producers, max]);
  const chips = categories.filter((c) => c.showOnHome);

  return (
    <Page>
      <CinematicHero home={home} site={site} />
      <HeroIntroduction />
      <DestinationsShowcase producers={producers} />
      <MapTeaser producers={producers} />
      <StageFourJourney config={config} experiences={experiences} categories={categories} producers={producers} />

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
