import { Page } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { useConfig } from "@/config/store";

export default function About() {
  const { pages, aboutValues, site } = useConfig();
  const copy = pages["about"]!;
  return (
    <Page title="About">
      <section className="mx-auto max-w-5xl px-5 pb-16 pt-6 sm:px-8 sm:pt-12 lg:pb-24">
        <p className="eyebrow">{copy["eyebrow"]}</p>
        <h1 className="display mt-3 max-w-3xl text-4xl sm:text-6xl">{copy["title"]}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{copy["text"]}</p>
        {copy["body"] ? <p className="mt-6 max-w-2xl whitespace-pre-line text-base leading-8 text-foreground/80">{copy["body"]}</p> : null}

        {aboutValues.length ? (
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {aboutValues.map((v) => (
              <div key={v.id} className="card-surface p-6">
                <h2 className="text-lg font-semibold text-primary">{v.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{v.text}</p>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-12 flex flex-wrap gap-3">
          {copy["ctaLabel"] ? <Button to="/producers" size="lg">{copy["ctaLabel"]}</Button> : null}
          {site.contactEmail ? <Button href={`mailto:${site.contactEmail}`} size="lg" variant="outline">{site.contactEmail}</Button> : null}
        </div>
      </section>
    </Page>
  );
}
