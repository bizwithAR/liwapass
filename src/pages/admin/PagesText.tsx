import { useState } from "react";
import { useConfigStore } from "@/config/store";
import { Card, PageTitle, TextField } from "@/components/admin/fields";

type F = { key: string; label: string; multiline?: boolean };
const SCHEMA: { id: string; title: string; fields: F[] }[] = [
  { id: "producers", title: "Producers directory", fields: [
    { key: "badge", label: "Badge (shown when demo badges are on)" }, { key: "titleStart", label: "Headline" }, { key: "titleAccent", label: "Headline (styled part)" },
    { key: "text", label: "Intro", multiline: true }, { key: "searchPlaceholder", label: "Search placeholder" }, { key: "allLabel", label: "“All” filter label" } ] },
  { id: "categories", title: "Categories page", fields: [{ key: "eyebrow", label: "Small heading" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }] },
  { id: "search", title: "Search page", fields: [{ key: "eyebrow", label: "Small heading" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "placeholder", label: "Search placeholder" }] },
  { id: "experiences", title: "Experiences page", fields: [{ key: "eyebrow", label: "Small heading" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }] },
  { id: "map", title: "Map page", fields: [{ key: "eyebrow", label: "Small heading" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "emptyText", label: "Text when no producer has a location", multiline: true }] },
  { id: "scan", title: "Scan page", fields: [{ key: "badge", label: "Badge" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "demoEyebrow", label: "Demo list small heading" }, { key: "demoTitle", label: "Demo list heading" }, { key: "note", label: "Footnote", multiline: true }] },
  { id: "pass", title: "My Pass page", fields: [{ key: "badge", label: "Badge" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "note", label: "Footnote", multiline: true }] },
  { id: "checkIns", title: "Check-in history", fields: [{ key: "badge", label: "Badge" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "emptyTitle", label: "Empty state title" }, { key: "emptyText", label: "Empty state text", multiline: true }, { key: "note", label: "Footnote", multiline: true }] },
  { id: "profile", title: "Profile page", fields: [{ key: "badge", label: "Badge" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "guestTitle", label: "Guest box title" }, { key: "guestText", label: "Guest box text", multiline: true }] },
  { id: "about", title: "About page", fields: [{ key: "eyebrow", label: "Small heading" }, { key: "title", label: "Headline" }, { key: "text", label: "Intro", multiline: true }, { key: "body", label: "Body text (blank lines make paragraphs)", multiline: true }, { key: "ctaLabel", label: "Button text" }] },
  { id: "notFound", title: "404 page", fields: [{ key: "title", label: "Title" }, { key: "text", label: "Text", multiline: true }] },
];

export default function PagesText() {
  const { config, update } = useConfigStore();
  const [active, setActive] = useState(SCHEMA[0]!.id);
  const page = SCHEMA.find((p) => p.id === active)!;
  return (
    <>
      <PageTitle title="Page text" description="Edit the words on every page. Pick a page, then change any line." />
      <div className="scrollbar-none -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {SCHEMA.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={active === p.id} onClick={() => setActive(p.id)}>{p.title}</button>)}
      </div>
      <Card title={page.title}>
        <div className="space-y-4">
          {page.fields.map((f) => (
            <TextField key={f.key} label={f.label} multiline={f.multiline} rows={f.key === "body" ? 6 : 3} value={config.pages[page.id]?.[f.key] ?? ""} onChange={(v) => update((d) => { (d.pages[page.id] ??= {})[f.key] = v; })} />
          ))}
        </div>
      </Card>
    </>
  );
}
