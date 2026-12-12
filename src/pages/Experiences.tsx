import { Link } from "react-router-dom";
import { ArrowUpRight, Mountain } from "lucide-react";
import { Page } from "@/components/Page";
import { DemoBadge, EmptyState } from "@/components/ui/bits";
import { SafeImage } from "@/components/ui/SafeImage";
import { Icon } from "@/components/icons";
import { useConfig } from "@/config/store";
import { usePublishedProducers } from "@/lib/selectors";

export default function Experiences() {
  const { experiences, pages } = useConfig();
  const copy = pages["experiences"]!;
  const producers = usePublishedProducers();
  const featured = experiences.filter((e) => e.published);
  const hosted = producers.flatMap((p) => p.experiences.map((x) => ({ ...x, producer: p })));

  return (
    <Page title="Experiences">
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pb-24">
        <div className="max-w-3xl">
          <p className="eyebrow">{copy["eyebrow"]}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">{copy["text"]}</p>
        </div>

        {featured.length ? (
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {featured.map((x) => (
              <article key={x.id} className="group relative min-h-[300px] overflow-hidden rounded-[var(--radius-4)] bg-primary text-primary-foreground shadow-[var(--shadow-card)]">
                <SafeImage quiet src={x.image} className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/45 to-transparent" />
                <div className="relative flex min-h-[300px] flex-col justify-end p-6 sm:p-8">
                  <span className="metal-surface mb-10 flex h-11 w-11 items-center justify-center rounded-full"><Icon name={x.icon} className="h-5 w-5" /></span>
                  <DemoBadge className="mb-3 self-start !bg-white/15 !text-white backdrop-blur-sm" />
                  <h2 className="text-2xl font-semibold tracking-[-0.03em]">{x.title}</h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-primary-foreground/80">{x.detail}</p>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        <h2 className="mt-16 text-2xl font-semibold text-primary">Hosted by producers</h2>
        {hosted.length ? (
          <div className="mt-6 divide-y divide-border rounded-[var(--radius-4)] border border-border bg-card px-5 shadow-[var(--shadow-card)]">
            {hosted.map((x) => (
              <Link key={`${x.producer.id}-${x.id}`} to={`/producers/${x.producer.slug}`} className="flex items-start justify-between gap-5 py-5 no-underline">
                <div>
                  <h3 className="font-semibold text-primary">{x.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{x.description}</p>
                  <p className="mt-2 text-xs font-bold text-accent2">{x.producer.name} · {x.producer.location}</p>
                </div>
                <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-accent rtl:-scale-x-100" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-6"><EmptyState icon={<Mountain className="h-6 w-6" />} title="No experiences yet" text="Add experiences to a producer in the admin panel." /></div>
        )}
      </section>
    </Page>
  );
}
