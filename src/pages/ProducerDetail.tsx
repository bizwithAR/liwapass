import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, Check, Mail, MapPin, QrCode, Sparkles } from "lucide-react";
import { BackLink, Page } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/bits";
import { SafeImage } from "@/components/ui/SafeImage";
import { useConfig } from "@/config/store";
import { typeLabel } from "@/lib/selectors";
import { SavedDiscoveryButton } from "@/components/SavedDiscoveryButton";

export default function ProducerDetail() {
  const config = useConfig();
  const { slug } = useParams();
  const producer = config.producers.find((p) => p.slug === slug && p.published);
  const [notice, setNotice] = useState(false);

  if (!producer) {
    return (
      <Page title="Producer not found">
        <section className="mx-auto max-w-xl px-5 py-24 text-center sm:px-8">
          <p className="eyebrow">Producer profile</p>
          <h1 className="mt-3 text-3xl font-semibold text-primary">This profile is not available.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Return to the directory to explore the available producers.</p>
          <Button to="/producers" className="mt-6">Back to producers</Button>
        </section>
      </Page>
    );
  }

  const email = producer.email || config.site.contactEmail;
  const mailto = email ? `mailto:${email}?subject=${encodeURIComponent(`Enquiry: ${producer.name}`)}` : "";
  const mapsHref = producer.lat != null && producer.lng != null ? `https://www.openstreetmap.org/?mlat=${producer.lat}&mlon=${producer.lng}#map=14/${producer.lat}/${producer.lng}` : "";

  return (
    <Page title={producer.name}>
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-2 sm:px-8 lg:px-10 lg:pb-24">
        <BackLink to="/producers">Back to producer directory</BackLink>

        <div className="relative overflow-hidden rounded-[var(--radius-hero)] bg-primary text-primary-foreground shadow-[var(--shadow-modal)]">
          <div className="relative h-72 sm:h-80 lg:h-[28rem]">
            <SafeImage quiet src={producer.image} tone={producer.tone} loading="eager" className="absolute inset-0 h-full w-full object-cover opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-primary/5" />
            <div className="absolute end-5 top-5 z-20"><SavedDiscoveryButton type="destination" itemId={`producer:${producer.id}`} name={producer.name} /></div>
            <div className="absolute inset-x-5 bottom-6 flex items-end gap-4 sm:inset-x-10 sm:bottom-10">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white/25 bg-secondary shadow-lg sm:h-28 sm:w-28 sm:rounded-3xl">
                <SafeImage src={producer.logoImage} tone={producer.tone} loading="eager" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0">
                <DemoBadge className="mb-3" />
                <h1 className="text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-5xl">{producer.name}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-primary-foreground/80 sm:text-sm">
                  <span className="text-accent">{typeLabel(config, producer.typeKey)}</span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {producer.location}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
          <div>
            <div className="flex flex-col gap-5 border-b border-border pb-10 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow">The story</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-primary">Made with a sense of place.</h2>
              </div>
              {mailto ? (
                <Button href={mailto} className="shrink-0"><Mail /> Enquire with producer</Button>
              ) : (
                <Button className="shrink-0" onClick={() => setNotice((v) => !v)}><Mail /> Enquire with producer</Button>
              )}
            </div>
            <p className="mt-8 max-w-2xl text-base leading-8 text-muted-foreground">{producer.story}</p>

            {notice ? (
              <div role="status" className="mt-6 flex items-start gap-3 rounded-2xl border border-accent/40 bg-highlight px-4 py-4 text-sm leading-6 text-highlight-foreground">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-accent2" />
                <div>
                  <p className="font-semibold">Enquiries are not connected yet.</p>
                  <p className="mt-1">Add an email address for this producer (or a site contact email) in the admin panel to turn this button into an email link.</p>
                </div>
              </div>
            ) : null}

            {producer.products.length > 0 ? (
              <section className="mt-14" aria-labelledby="cat-h">
                <p className="eyebrow">What they make</p>
                <h2 id="cat-h" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-primary sm:text-3xl">Product catalogue</h2>
                <div className="mt-7 grid gap-5 sm:grid-cols-2">
                  {producer.products.map((p) => (
                    <article key={p.id} className="overflow-hidden rounded-[var(--radius-4)] border border-border bg-card shadow-[var(--shadow-card)]">
                      <div className="h-44 overflow-hidden" style={{ backgroundColor: producer.tone }}>
                        <SafeImage src={p.image} tone={producer.tone} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                      </div>
                      <div className="p-5">
                        <h3 className="text-lg font-semibold text-primary">{p.name}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">{p.description}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {producer.experiences.length > 0 ? (
              <section className="mt-14" aria-labelledby="pe-h">
                <p className="eyebrow">Spend some time</p>
                <h2 id="pe-h" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-primary sm:text-3xl">Available experiences</h2>
                <div className="mt-7 divide-y divide-border rounded-[var(--radius-4)] border border-border bg-card px-5 shadow-[var(--shadow-card)]">
                  {producer.experiences.map((x) => (
                    <div key={x.id} className="flex items-start justify-between gap-5 py-5">
                      <div>
                        <h3 className="font-semibold text-primary">{x.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">{x.description}</p>
                      </div>
                      <SavedDiscoveryButton type="experience" itemId={`producer:${producer.id}:${x.id}`} name={x.title} className="border-border bg-card shadow-sm" />
                      <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-accent" />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className="space-y-5 lg:pt-1">
            <div className="card-surface p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-accent2"><MapPin className="h-4 w-4" /> Visit</div>
              <p className="mt-3 text-lg font-semibold text-primary">{producer.location}</p>
              {mapsHref ? (
                <a href={mapsHref} target="_blank" rel="noreferrer" className="link-underline mt-3 inline-block text-sm">Open on the map</a>
              ) : (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Exact location details are not listed yet.</p>
              )}
            </div>
            <div className="rounded-[var(--radius-4)] border border-accent/30 bg-highlight p-5 text-highlight-foreground">
              <div className="flex items-center gap-2 text-xs font-bold text-accent2"><QrCode className="h-4 w-4" /> Check in</div>
              <h2 className="mt-3 text-lg font-semibold">Scan your visit</h2>
              <p className="mt-2 text-sm leading-6 opacity-80">Scan the QR code on site to collect {config.points.checkInPoints} points.</p>
              <Button to="/scan" size="sm" pill className="mt-4"><Check /> Open scanner</Button>
            </div>
            {config.site.showDemoBadges ? (
              <div className="rounded-[var(--radius-4)] bg-primary p-5 text-primary-foreground shadow-[var(--shadow-card)]">
                <Sparkles className="h-5 w-5 text-accent" />
                <p className="mt-4 text-sm leading-6 opacity-80">Every listing on this screen is fictional demo content. No businesses or partnerships are verified.</p>
              </div>
            ) : null}
            <Link to="/map" className="link-underline block text-sm">See all producers on the map</Link>
          </aside>
        </div>
      </section>
    </Page>
  );
}
