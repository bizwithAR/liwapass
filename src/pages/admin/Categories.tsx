import { Plus } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { Grid, IconSelect, ImageField, ItemShell, PageTitle, TextField, Toggle, Card } from "@/components/admin/fields";
import { moveItem, slugify, uid } from "@/lib/utils";

export default function Categories() {
  const { config, update } = useConfigStore();
  const list = config.categories;
  return (
    <>
      <PageTitle title="Categories" description="Collections shown on the Categories page, the home strip and as search filters. Each one bundles one or more producer types."
        actions={<button className="btn btn--primary btn--sm" onClick={() => update((d) => { const id = uid("cat"); d.categories.push({ id, slug: id, name: "New category", eyebrow: "", description: "", image: "", icon: "star", typeKeys: [], trailNote: "", eventNote: "", showOnHome: true }); })}><Plus /> Add category</button>} />
      <Card>
        <div className="space-y-3">
          {list.map((c, i) => (
            <ItemShell key={c.id} index={i} count={list.length} title={c.name} subtitle={`/categories/${c.slug}`} defaultOpen={c.name === "New category"}
              onMove={(to) => update((d) => { d.categories = moveItem(d.categories, i, to); })} onDelete={() => update((d) => { d.categories.splice(i, 1); })}>
              <Grid>
                <TextField label="Name" value={c.name} onChange={(v) => update((d) => { d.categories[i]!.name = v; })} />
                <TextField label="Page address (slug)" value={c.slug} hint={`/categories/${c.slug}`} onChange={(v) => update((d) => { d.categories[i]!.slug = slugify(v); })} />
                <TextField label="Small heading" value={c.eyebrow} onChange={(v) => update((d) => { d.categories[i]!.eyebrow = v; })} />
                <IconSelect label="Icon" value={c.icon} onChange={(v) => update((d) => { d.categories[i]!.icon = v; })} />
              </Grid>
              <TextField label="Description" multiline rows={2} value={c.description} onChange={(v) => update((d) => { d.categories[i]!.description = v; })} />
              <Grid>
                <TextField label="Trail note" value={c.trailNote} onChange={(v) => update((d) => { d.categories[i]!.trailNote = v; })} />
                <TextField label="Event note" value={c.eventNote} onChange={(v) => update((d) => { d.categories[i]!.eventNote = v; })} />
              </Grid>
              <ImageField label="Image" value={c.image} hint="Leave empty to use the first matching producer's cover image." onChange={(v) => update((d) => { d.categories[i]!.image = v; })} />
              <div>
                <p className="mb-2 text-sm font-semibold">Producer types in this category</p>
                <div className="flex flex-wrap gap-2">
                  {config.types.map((t) => {
                    const on = c.typeKeys.includes(t.key);
                    return <button key={t.key} type="button" aria-pressed={on} className="chip" onClick={() => update((d) => { const l = d.categories[i]!.typeKeys; d.categories[i]!.typeKeys = on ? l.filter((k) => k !== t.key) : [...l, t.key]; })}>{t.label}</button>;
                  })}
                </div>
              </div>
              <Toggle label="Show on the home page strip" checked={c.showOnHome} onChange={(v) => update((d) => { d.categories[i]!.showOnHome = v; })} />
            </ItemShell>
          ))}
        </div>
      </Card>
    </>
  );
}
