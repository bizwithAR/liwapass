import { useConfigStore } from "@/config/store";
import { Card, Grid, ImageField, PageTitle, TextField, Toggle } from "@/components/admin/fields";

type Group = "hero" | "intro" | "destinations" | "mapTeaser" | "featured" | "categoriesStrip" | "producers" | "experiences" | "seasonal";

export default function HomeEditor() {
  const { config, update } = useConfigStore();
  const h = config.home;
  const f = (group: Group, key: string, label: string, extra?: { multiline?: boolean; hint?: string }) => (
    <TextField key={`${group}.${key}`} label={label} value={(h[group] as Record<string, string>)[key] ?? ""} multiline={extra?.multiline} rows={3} hint={extra?.hint} onChange={(v) => update((d) => { (d.home[group] as Record<string, string>)[key] = v; })} />
  );
  const img = (group: Group, key: string, label: string, hint?: string) => (
    <ImageField label={label} hint={hint} value={(h[group] as Record<string, string>)[key] ?? ""} onChange={(v) => update((d) => { (d.home[group] as Record<string, string>)[key] = v; })} />
  );
  return (
    <>
      <PageTitle title="Home page" description="Show or hide sections and edit their text and pictures. Leave a text empty to hide that element." />
      <div className="space-y-6">
        <Card title="Sections">
          <Grid>
            <Toggle label="Introduction (“Welcome to…”)" checked={h.sections.intro} onChange={(v) => update((d) => { d.home.sections.intro = v; })} />
            <Toggle label="Destinations grid" checked={h.sections.destinations} onChange={(v) => update((d) => { d.home.sections.destinations = v; })} />
            <Toggle label="Map teaser" checked={h.sections.mapTeaser} onChange={(v) => update((d) => { d.home.sections.mapTeaser = v; })} />
            <Toggle label="Category strip" checked={h.sections.categories} onChange={(v) => update((d) => { d.home.sections.categories = v; })} />
            <Toggle label="Featured producers" checked={h.sections.producers} onChange={(v) => update((d) => { d.home.sections.producers = v; })} />
            <Toggle label="Local experiences" checked={h.sections.experiences} onChange={(v) => update((d) => { d.home.sections.experiences = v; })} />
            <Toggle label="Seasonal highlight" checked={h.sections.seasonal} onChange={(v) => update((d) => { d.home.sections.seasonal = v; })} />
          </Grid>
        </Card>

        <Card title="Hero (top of the page)">
          <div className="space-y-4">
            <Grid>{f("hero", "kicker", "Small line above the headline", { hint: "Shown after the region name from Branding." })}{f("hero", "searchPlaceholder", "Search placeholder")}</Grid>
            <Grid>{f("hero", "line", "Headline, first line")}{f("hero", "word", "Headline, big word", { hint: "A full stop at the end is shown in the accent colour." })}</Grid>
            {f("hero", "text", "Intro text", { multiline: true })}
            <Grid>{f("hero", "searchButton", "Search button text")}<div /></Grid>
            <Grid>{f("hero", "metaLeft", "Bottom line, left")}{f("hero", "metaRight", "Bottom line, right")}</Grid>
            {f("hero", "videoUrl", "Background video link", { hint: "An .mp4 link, or /media/your-file.mp4 for a file in public/media. The video plays as you scroll. Leave empty to use only the picture." })}
            {img("hero", "posterImage", "Background picture", "Shown while the video loads, and when there is no video.")}
          </div>
        </Card>

        <Card title="Introduction">
          <div className="space-y-4">
            <Grid>{f("intro", "eyebrow", "Small heading")}{f("intro", "title", "Heading")}</Grid>
            {f("intro", "text", "Text", { multiline: true })}
            <Grid>{f("intro", "linkLabel", "Link text", { hint: "Leave empty to hide the link." })}{f("intro", "linkPath", "Link page", { hint: "A page path such as /experiences." })}</Grid>
          </div>
        </Card>

        <Card title="Destinations grid">
          <Grid>{f("destinations", "eyebrow", "Small heading")}{f("destinations", "title", "Heading")}</Grid>
          <p className="mt-3 text-xs text-muted-foreground">The four cards are the first four published producers, in the order set under Producers. Their names, pictures, places and descriptions are edited there.</p>
        </Card>

        <Card title="Map teaser">
          <div className="space-y-4">
            <Grid>{f("mapTeaser", "eyebrow", "Small heading")}{f("mapTeaser", "title", "Heading")}</Grid>
            {f("mapTeaser", "text", "Text", { multiline: true })}
            <Grid>{f("mapTeaser", "linkLabel", "Link text")}{f("mapTeaser", "overlayLabel", "Button on the map")}</Grid>
            {f("mapTeaser", "emptyText", "Text when no places have a location")}
            <p className="text-xs text-muted-foreground">The map shows every published producer that has a location set.</p>
          </div>
        </Card>

        <Card title="Category strip">
          <Grid>{f("categoriesStrip", "eyebrow", "Small heading")}{f("categoriesStrip", "title", "Heading")}</Grid>
          <p className="mt-3 text-xs text-muted-foreground">Which categories appear here is set per category.</p>
        </Card>

        <Card title="Featured producers">
          <div className="space-y-4">
            <Grid>{f("producers", "eyebrow", "Small heading")}{f("producers", "title", "Heading")}</Grid>
            <Grid>{f("producers", "note", "Side note")}{f("producers", "linkLabel", "“See all” button text")}</Grid>
            <TextField label="How many to show" type="number" value={h.producers.maxItems} onChange={(v) => update((d) => { d.home.producers.maxItems = v; })} hint="0 shows all published producers." />
          </div>
        </Card>

        <Card title="Local experiences section">
          <Grid>{f("experiences", "eyebrow", "Small heading")}{f("experiences", "title", "Heading")}</Grid>
          <div className="mt-4">{f("experiences", "linkLabel", "Scroll link text", { hint: "Scrolls to the seasonal section." })}</div>
          <p className="mt-3 text-xs text-muted-foreground">The cards themselves are edited under Highlights &amp; About.</p>
        </Card>

        <Card title="Seasonal highlight">
          <div className="space-y-4">
            <Grid>{f("seasonal", "badge", "Image badge")}{f("seasonal", "eyebrow", "Small heading")}</Grid>
            {f("seasonal", "title", "Heading", { multiline: true })}
            {f("seasonal", "text", "Text", { multiline: true })}
            <Grid>{f("seasonal", "linkLabel", "Button text")}{f("seasonal", "linkPath", "Button link")}</Grid>
            {img("seasonal", "image", "Image")}
          </div>
        </Card>
      </div>
    </>
  );
}
