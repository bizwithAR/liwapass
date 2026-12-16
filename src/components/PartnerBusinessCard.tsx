import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { SafeImage } from "@/components/ui/SafeImage";
import { businessLocation, type PublicBusiness } from "@/lib/publicBusinesses";
import { SavedDiscoveryButton } from "@/components/SavedDiscoveryButton";

export function PartnerBusinessCard({ business }: { business: PublicBusiness }) {
  const location = businessLocation(business);
  return (
    <article className="group relative overflow-hidden rounded-[var(--radius-4)] border border-border bg-card shadow-[var(--shadow-card)] lift">
      <div className="relative h-56 overflow-hidden bg-secondary">
        <SafeImage src={business.cover_image_url || business.logo_url || undefined} alt={business.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute start-4 top-4 rounded-full border border-white/30 bg-primary/90 px-3 py-1.5 text-xs font-bold text-primary-foreground shadow">Local business</span>
        <div className="absolute end-4 top-4 z-20"><SavedDiscoveryButton type="business" itemId={business.id} name={business.name} /></div>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-accent2">{business.category?.trim() || "Local business"}</p>
            <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.03em] text-primary">
              <Link to={`/businesses/${business.id}`} className="no-underline after:absolute after:inset-0 after:content-['']">{business.name}</Link>
            </h3>
          </div>
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary transition-colors group-hover:bg-accent group-hover:text-accent-foreground"><ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" /></span>
        </div>
        {business.short_description ? <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{business.short_description}</p> : null}
        {location ? <div className="mt-5 flex items-center gap-1.5 border-t border-border pt-4 text-xs font-semibold text-muted-foreground"><MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />{location}</div> : null}
      </div>
    </article>
  );
}
