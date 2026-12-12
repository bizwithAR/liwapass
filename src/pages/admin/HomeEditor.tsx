import { useConfigStore } from "@/config/store";
import { Card, Grid, ImageField, PageTitle, TextField, Toggle } from "@/components/admin/fields";

type Group = "hero" | "featured" | "categoriesStrip" | "producers" | "experiences" | "seasonal";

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
            <Toggle label="Category strip" checked={h.sections.categories} onChange={(v) => update((d) => { d.home.sections.categories = v; })} />
            <Toggle label="Featured producers" checked={h.sections.producers} onChange={(v) => update((d) => { d.home.sections.producers = v; })} />
            <Toggle label="Local experiences" checked={h.sections.experiences} onChange={(v) => update((d) => { d.home.sections.experiences = v; })} />
            <Toggle label="Seasonal highlight" checked={h.sections.seasonal} onChange={(v) => update((d) => { d.home.sections.seasonal = v; })} />
          </Grid>
        </Card>

        <Card title="Hero">
          <div className="space-y-4">
            <Grid>{f("hero", "badge", "Small badge")}{f("hero", "searchPlaceholder", "Search placeholder")}</Grid>
            <Grid>{f("hero", "titleStart", "Headline")}{f("hero", "titleAccent", "Headline (styled part)")}</Grid>
            {f("hero", "text", "Intro text", { multiline: true })}
          </div>
        </Card>

        <Card title="Hero feature card">
          <div className="space-y-4">
            <Grid>{f("featured", "label", "Label")}{f("featured", "counter", "Counter text", { hint: "e.g. 01 / 04. Leave empty to hide." })}</Grid>
            {f("featured", "title", "Title")}
            {f("featured", "text", "Text", { multiline: true })}
            <Grid>{f("featured", "ctaLabel", "Button text")}{f("featured", "ctaLink", "Button link", { hint: "A page path such as /experiences." })}</Grid>
            {img("featured", "image", "Image")}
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
