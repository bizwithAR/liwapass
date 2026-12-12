import { useConfigStore } from "@/config/store";
import { Card, Grid, IconSelect, ItemShell, Notice, PageTitle, TextField, Toggle } from "@/components/admin/fields";
import { moveItem, uid } from "@/lib/utils";
import { Plus } from "lucide-react";

const KNOWN = ["/", "/producers", "/categories", "/experiences", "/search", "/map", "/scan", "/pass", "/check-ins", "/profile", "/about"];

export default function NavigationPage() {
  const { config, update } = useConfigStore();
  const items = config.navigation;
  const islandCount = items.filter((i) => i.enabled && i.island).length;
  return (
    <>
      <PageTitle
        title="Navigation"
        description="Choose which pages appear in the floating island / bottom bar (best with 3–5) and in the top header (larger screens)."
        actions={<button className="btn btn--primary btn--sm" onClick={() => update((d) => { d.navigation.push({ id: uid("nav"), label: "New link", path: "/", icon: "star", enabled: true, island: false, header: true }); })}><Plus /> Add link</button>}
      />
      {islandCount > 6 ? <div className="mb-4"><Notice tone="warn">The island has {islandCount} items. More than 6 gets cramped on small phones.</Notice></div> : null}
      <Card>
        <div className="space-y-3">
          {items.map((it, i) => (
            <ItemShell key={it.id} index={i} count={items.length} title={it.label} subtitle={`${it.path}${it.enabled ? "" : " · hidden"}`} onMove={(to) => update((d) => { d.navigation = moveItem(d.navigation, i, to); })} onDelete={() => update((d) => { d.navigation.splice(i, 1); })}>
              <Grid>
                <TextField label="Label" value={it.label} onChange={(v) => update((d) => { d.navigation[i]!.label = v; })} />
                <div>
                  <TextField label="Link" value={it.path} onChange={(v) => update((d) => { d.navigation[i]!.path = v; })} hint="A page path like /map, or any custom path." />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {KNOWN.map((k) => <button key={k} type="button" className="chip !px-2.5 !py-1" onClick={() => update((d) => { d.navigation[i]!.path = k; })}>{k}</button>)}
                  </div>
                </div>
              </Grid>
              <IconSelect label="Icon" value={it.icon} onChange={(v) => update((d) => { d.navigation[i]!.icon = v; })} />
              <Grid cols={3}>
                <Toggle label="Visible" checked={it.enabled} onChange={(v) => update((d) => { d.navigation[i]!.enabled = v; })} />
                <Toggle label="In island / bottom bar" checked={it.island} onChange={(v) => update((d) => { d.navigation[i]!.island = v; })} />
                <Toggle label="In header" checked={it.header} onChange={(v) => update((d) => { d.navigation[i]!.header = v; })} />
              </Grid>
            </ItemShell>
          ))}
        </div>
      </Card>
    </>
  );
}
