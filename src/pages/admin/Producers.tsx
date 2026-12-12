import { useMemo, useState } from "react";
import { ExternalLink, Plus, Search } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { Card, ColorField, Grid, ImageField, ItemShell, NumberField, PageTitle, SelectField, TextField, Toggle } from "@/components/admin/fields";
import { moveItem, slugify, uid } from "@/lib/utils";
import type { Producer } from "@/config/types";
import { Link } from "react-router-dom";

export default function Producers() {
  const { config, update } = useConfigStore();
  const [q, setQ] = useState("");
  const list = config.producers;
  const visible = useMemo(() => list.map((p, i) => ({ p, i })).filter(({ p }) => !q.trim() || `${p.name} ${p.location}`.toLowerCase().includes(q.trim().toLowerCase())), [list, q]);
  const edit = (i: number, fn: (p: Producer) => void) => update((d) => fn(d.producers[i]!));

  function add() {
    const id = uid("producer");
    update((d) => {
      d.producers.unshift({ id, slug: id, name: "New producer", typeKey: d.types[0]?.key ?? "", description: "", location: "", story: "", image: "", logoImage: "", tone: "#ead4ad", email: "", lat: null, lng: null, published: false, products: [], experiences: [] });
    });
    setQ("");
  }

  return (
    <>
      <PageTitle title="Producers" description="The growers, makers and hosts shown on the site. New producers start as drafts: switch on “Published” when ready."
        actions={<button className="btn btn--primary btn--sm" onClick={add}><Plus /> Add producer</button>} />

      <Card title="Producer types" description="Types group producers in the directory filters. Categories then bundle one or more types.">
        <div className="space-y-2">
          {config.types.map((t, i) => (
            <div key={i} className="flex gap-2">
              <input className="field" aria-label="Type label" value={t.label} onChange={(e) => update((d) => { d.types[i]!.label = e.target.value; })} />
              <input className="field max-w-[11rem] font-mono text-xs" aria-label="Type key" value={t.key} readOnly title="The key is fixed once created" />
              <button className="btn btn--danger btn--sm" disabled={config.producers.some((p) => p.typeKey === t.key)} title={config.producers.some((p) => p.typeKey === t.key) ? "In use by a producer" : "Delete"} onClick={() => update((d) => { d.types.splice(i, 1); d.categories.forEach((c) => { c.typeKeys = c.typeKeys.filter((k) => k !== t.key); }); })}>Delete</button>
            </div>
          ))}
        </div>
        <button className="btn btn--outline btn--sm mt-3" onClick={() => update((d) => { const label = `Type ${d.types.length + 1}`; d.types.push({ key: slugify(label) + "-" + Math.random().toString(36).slice(2, 5), label }); })}><Plus /> Add type</button>
      </Card>

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input className="field ps-10" placeholder="Search producers" aria-label="Search producers" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="mt-4 space-y-3">
        {visible.map(({ p, i }) => (
          <ItemShell key={p.id} index={i} count={list.length} defaultOpen={p.name === "New producer"} title={p.name} subtitle={`${p.published ? "Published" : "Draft"} · ${p.location || "no location"}`}
            leading={<span className="h-10 w-10 shrink-0 overflow-hidden rounded-[var(--radius-2)] bg-secondary">{p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : null}</span>}
            onMove={q ? undefined : (to) => update((d) => { d.producers = moveItem(d.producers, i, to); })}
            onDelete={() => update((d) => { d.producers.splice(i, 1); })}>
            <Toggle label="Published" checked={p.published} onChange={(v) => edit(i, (x) => { x.published = v; })} hint="Drafts are hidden from visitors." />
            <Grid>
              <TextField label="Name" value={p.name} onChange={(v) => edit(i, (x) => { x.name = v; })} />
              <TextField label="Page address (slug)" value={p.slug} onChange={(v) => edit(i, (x) => { x.slug = slugify(v); })} hint={`/producers/${p.slug}`} />
              <SelectField label="Type" value={p.typeKey} options={config.types.map((t) => ({ value: t.key, label: t.label }))} onChange={(v) => edit(i, (x) => { x.typeKey = v; })} />
              <TextField label="Location name" value={p.location} onChange={(v) => edit(i, (x) => { x.location = v; })} />
            </Grid>
            <TextField label="Short description" multiline rows={2} value={p.description} onChange={(v) => edit(i, (x) => { x.description = v; })} />
            <TextField label="Story" multiline rows={5} value={p.story} onChange={(v) => edit(i, (x) => { x.story = v; })} />
            <Grid>
              <ImageField label="Cover image" value={p.image} onChange={(v) => edit(i, (x) => { x.image = v; })} />
              <ImageField label="Logo / avatar" value={p.logoImage} onChange={(v) => edit(i, (x) => { x.logoImage = v; })} />
            </Grid>
            <Grid cols={3}>
              <ColorField label="Placeholder colour" value={p.tone} onChange={(v) => edit(i, (x) => { x.tone = v; })} />
              <NumberField label="Latitude" step={0.0001} value={p.lat} onChange={(v) => edit(i, (x) => { x.lat = v; })} hint="For the map. Right-click a spot in Google Maps to copy." />
              <NumberField label="Longitude" step={0.0001} value={p.lng} onChange={(v) => edit(i, (x) => { x.lng = v; })} />
            </Grid>
            <TextField label="Enquiry email (optional)" type="email" value={p.email} onChange={(v) => edit(i, (x) => { x.email = v; })} />

            <div>
              <p className="mb-2 text-sm font-bold">Products</p>
              <div className="space-y-2">
                {p.products.map((pr, j) => (
                  <ItemShell key={pr.id} index={j} count={p.products.length} title={pr.name} onMove={(to) => edit(i, (x) => { x.products = moveItem(x.products, j, to); })} onDelete={() => edit(i, (x) => { x.products.splice(j, 1); })}>
                    <TextField label="Name" value={pr.name} onChange={(v) => edit(i, (x) => { x.products[j]!.name = v; })} />
                    <TextField label="Description" multiline rows={2} value={pr.description} onChange={(v) => edit(i, (x) => { x.products[j]!.description = v; })} />
                    <ImageField label="Image" value={pr.image} onChange={(v) => edit(i, (x) => { x.products[j]!.image = v; })} />
                  </ItemShell>
                ))}
              </div>
              <button className="btn btn--outline btn--sm mt-2" onClick={() => edit(i, (x) => { x.products.push({ id: uid("prod"), name: "New product", description: "", image: "" }); })}><Plus /> Add product</button>
            </div>

            <div>
              <p className="mb-2 text-sm font-bold">Experiences</p>
              <div className="space-y-2">
                {p.experiences.map((ex, j) => (
                  <ItemShell key={ex.id} index={j} count={p.experiences.length} title={ex.title} onMove={(to) => edit(i, (x) => { x.experiences = moveItem(x.experiences, j, to); })} onDelete={() => edit(i, (x) => { x.experiences.splice(j, 1); })}>
                    <TextField label="Title" value={ex.title} onChange={(v) => edit(i, (x) => { x.experiences[j]!.title = v; })} />
                    <TextField label="Description" multiline rows={2} value={ex.description} onChange={(v) => edit(i, (x) => { x.experiences[j]!.description = v; })} />
                  </ItemShell>
                ))}
              </div>
              <button className="btn btn--outline btn--sm mt-2" onClick={() => edit(i, (x) => { x.experiences.push({ id: uid("exp"), title: "New experience", description: "" }); })}><Plus /> Add experience</button>
            </div>

            <Link to={`/producers/${p.slug}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary underline"><ExternalLink className="h-3.5 w-3.5" /> Preview this producer page</Link>
          </ItemShell>
        ))}
        {visible.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No producers match.</p> : null}
      </div>
    </>
  );
}
