import { Link, useParams } from "react-router-dom";
import { ExternalLink, MapPin } from "lucide-react";
import { BackLink, Page } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { SafeImage } from "@/components/ui/SafeImage";
import { businessLocation, refreshPublicBusinesses, usePublicBusinesses } from "@/lib/publicBusinesses";
import { SavedDiscoveryButton } from "@/components/SavedDiscoveryButton";

export default function PartnerBusinessDetail() {
  const { id } = useParams();
  const { status, businesses, error } = usePublicBusinesses();
  const business = businesses.find((item) => item.id === id);
  const location = business ? businessLocation(business) : "";
  const hasCoordinates = business?.latitude != null && business.longitude != null;
  const mapsHref = hasCoordinates
    ? `https://www.openstreetmap.org/?mlat=${business.latitude}&mlon=${business.longitude}#map=15/${business.latitude}/${business.longitude}`
    : "";

  if (!business) {
    return (
      <Page title="Local business">
        <section className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
          {status === "loading" || status === "idle" ? <p className="text-sm text-muted-foreground">Loading business listing…</p> : (
            <>
              <p className="eyebrow">Local business</p>
              <h1 className="mt-3 text-3xl font-semibold text-primary">This listing is not available.</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">It may have been suspended, or public listings may be temporarily unavailable.</p>
              <div className="mt-6 flex justify-center gap-3"><Button variant="outline" onClick={() => void refreshPublicBusinesses(true)}>Try again</Button><Button to="/producers">Explore businesses</Button></div>
            </>
          )}
        </section>
      </Page>
    );
  }

  return (
    <Page title={business.name}>
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-2 sm:px-8 lg:px-10 lg:pb-24">
        <BackLink to="/producers">Back to directory</BackLink>
        <div className="relative overflow-hidden rounded-[var(--radius-hero)] bg-primary text-primary-foreground shadow-[var(--shadow-modal)]">
          <div className="relative h-72 sm:h-80 lg:h-[28rem]">
            <SafeImage quiet src={business.cover_image_url || business.logo_url || undefined} alt={business.name} className="absolute inset-0 h-full w-full object-cover opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-primary/5" />
            <div className="absolute end-5 top-5 z-20"><SavedDiscoveryButton type="business" itemId={business.id} name={business.name} /></div>
            <div className="absolute inset-x-5 bottom-6 flex items-end gap-4 sm:inset-x-10 sm:bottom-10">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white/25 bg-secondary shadow-lg sm:h-28 sm:w-28 sm:rounded-3xl"><SafeImage src={business.logo_url || undefined} alt={`${business.name} logo`} className="h-full w-full object-cover" /></div>
              <div className="min-w-0">
                <span className="mb-3 inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-bold">Local business</span>
                <h1 className="text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-5xl">{business.name}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-primary-foreground/80 sm:text-sm">
                  {business.category ? <span className="text-accent">{business.category}</span> : null}
                  {location ? <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{location}</span> : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
          <div>
            <p className="eyebrow">About this business</p>
            {business.description ? <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-8 text-muted-foreground">{business.description}</p> : business.short_description ? <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-8 text-muted-foreground">{business.short_description}</p> : null}
          </div>
          <aside>
            <div className="card-surface p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-accent2"><MapPin className="h-4 w-4" /> Visit</div>
              {location ? <p className="mt-3 text-lg font-semibold text-primary">{location}</p> : <p className="mt-3 text-sm text-muted-foreground">Location details are not listed.</p>}
              {mapsHref ? <a href={mapsHref} target="_blank" rel="noreferrer" className="link-underline mt-3 inline-flex items-center gap-1.5 text-sm">Open map <ExternalLink className="h-3.5 w-3.5" /></a> : null}
            </div>
            <p className="mt-5 text-xs leading-5 text-muted-foreground">A Liwa Pass local business partner. Product and contact information are not listed here.</p>
            <Link to="/map" className="link-underline mt-5 block text-sm">Explore the map</Link>
          </aside>
        </div>
      </section>
    </Page>
  );
}
