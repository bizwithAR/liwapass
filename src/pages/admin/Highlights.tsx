import { Plus } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { Card, Grid, IconSelect, ImageField, ItemShell, PageTitle, TextField, Toggle } from "@/components/admin/fields";
import { moveItem, uid } from "@/lib/utils";

export default function Highlights() {
  const { config, update } = useConfigStore();
  const { experiences, aboutValues } = config;
  return (
    <>
      <PageTitle title="Highlights & About" description="Big experience cards (home page and Experiences page) and the value cards on the About page." />
      <div className="space-y-6">
        <Card title="Experience highlights" actions={<button className="btn btn--primary btn--sm" onClick={() => update((d) => { d.experiences.push({ id: uid("x"), title: "New experience", detail: "", image: "", icon: "sun", published: true }); })}><Plus /> Add</button>}>
          <div className="space-y-3">
            {experiences.map((x, i) => (
              <ItemShell key={x.id} index={i} count={experiences.length} title={x.title} subtitle={x.published ? "Published" : "Hidden"} onMove={(to) => update((d) => { d.experiences = moveItem(d.experiences, i, to); })} onDelete={() => update((d) => { d.experiences.splice(i, 1); })}>
                <Toggle label="Published" checked={x.published} onChange={(v) => update((d) => { d.experiences[i]!.published = v; })} />
                <TextField label="Title" value={x.title} onChange={(v) => update((d) => { d.experiences[i]!.title = v; })} />
                <TextField label="Description" multiline rows={2} value={x.detail} onChange={(v) => update((d) => { d.experiences[i]!.detail = v; })} />
                <Grid><ImageField label="Image" value={x.image} onChange={(v) => update((d) => { d.experiences[i]!.image = v; })} /><IconSelect label="Icon" value={x.icon} onChange={(v) => update((d) => { d.experiences[i]!.icon = v; })} /></Grid>
              </ItemShell>
            ))}
          </div>
        </Card>
        <Card title="About page values" actions={<button className="btn btn--primary btn--sm" onClick={() => update((d) => { d.aboutValues.push({ id: uid("v"), title: "New value", text: "" }); })}><Plus /> Add</button>}>
          <div className="space-y-3">
            {aboutValues.map((v, i) => (
              <ItemShell key={v.id} index={i} count={aboutValues.length} title={v.title} onMove={(to) => update((d) => { d.aboutValues = moveItem(d.aboutValues, i, to); })} onDelete={() => update((d) => { d.aboutValues.splice(i, 1); })}>
                <TextField label="Title" value={v.title} onChange={(val) => update((d) => { d.aboutValues[i]!.title = val; })} />
                <TextField label="Text" multiline rows={2} value={v.text} onChange={(val) => update((d) => { d.aboutValues[i]!.text = val; })} />
              </ItemShell>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">The About page's headline and paragraphs are under “Page text”.</p>
        </Card>
      </div>
    </>
  );
}
