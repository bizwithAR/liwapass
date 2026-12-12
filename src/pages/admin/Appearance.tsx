import { Check, Copy, Eye, Trash2 } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { allThemes, BUILTIN_THEMES, THEME_COLOR_FIELDS } from "@/config/themes";
import type { FontPreset, RadiusPreset, Theme } from "@/config/types";
import { Card, ColorField, Grid, Notice, PageTitle, SelectField, TextField, Toggle } from "@/components/admin/fields";
import { cn, uid } from "@/lib/utils";

function Swatch({ theme, selected, onClick, children }: { theme: Theme; selected?: boolean; onClick?: () => void; children?: React.ReactNode }) {
  const c = theme.colors;
  return (
    <div className={cn("rounded-[var(--radius-3)] border p-3 transition-colors", selected ? "border-accent ring-2 ring-accent/40" : "border-border")}>
      <button type="button" onClick={onClick} className="block w-full text-start" aria-pressed={selected}>
        <div className="overflow-hidden rounded-[var(--radius-2)] border" style={{ background: c.background, borderColor: c.border }}>
          <div className="flex items-center justify-between px-3 py-2" style={{ color: c.foreground }}>
            <span className="text-xs font-bold">Aa</span>
            <span className="h-2 w-8 rounded-full" style={{ background: c.accent }} />
          </div>
          <div className="mx-2 mb-2 rounded-md p-2" style={{ background: c.card, border: `1px solid ${c.border}` }}>
            <div className="h-2 w-2/3 rounded" style={{ background: c.foreground, opacity: 0.8 }} />
            <div className="mt-1.5 h-2 w-1/2 rounded" style={{ background: c.mutedForeground, opacity: 0.6 }} />
            <div className="mt-2 inline-block rounded-full px-3 py-1 text-[10px] font-bold" style={{ background: c.primary, color: c.primaryForeground }}>Button</div>
          </div>
        </div>
        <span className="mt-2 flex items-center justify-between text-sm font-bold">
          <span>{theme.name}</span>
          {selected ? <Check className="h-4 w-4 text-accent" /> : <span className="text-xs font-semibold text-muted-foreground">{theme.mode}</span>}
        </span>
      </button>
      {children}
    </div>
  );
}

export default function Appearance() {
  const { config, update } = useConfigStore();
  const a = config.appearance;
  const themes = allThemes(a.customThemes);

  function duplicate(t: Theme) {
    const id = uid("theme");
    update((d) => { d.appearance.customThemes.push({ id, name: `${t.name} copy`, mode: t.mode, colors: { ...t.colors } }); d.appearance.visitorThemeIds.push(id); });
  }

  return (
    <>
      <PageTitle title="Themes" description="Pick the default look, decide which themes visitors may switch between, or build your own." />
      <div className="space-y-6">
        <Card title="Default theme" description="Selecting a theme applies it to the site preview straight away. Press save to publish it.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {themes.map((t) => (
              <Swatch key={t.id} theme={t} selected={a.themeId === t.id} onClick={() => update((d) => { d.appearance.themeId = t.id; })}>
                <div className="mt-2 flex gap-1.5">
                  <button type="button" className="btn btn--ghost btn--sm !px-2" onClick={() => duplicate(t)} aria-label={`Duplicate ${t.name}`}><Copy /> Customise</button>
                </div>
              </Swatch>
            ))}
          </div>
        </Card>

        <Card title="Visitors">
          <div className="space-y-4">
            <Toggle label="Let visitors choose a theme" checked={a.allowVisitorThemes} onChange={(v) => update((d) => { d.appearance.allowVisitorThemes = v; })} hint="Adds a palette button to the header and a theme picker to the Profile page. The choice is remembered on their device." />
            {a.allowVisitorThemes ? (
              <div>
                <p className="mb-2 text-sm font-semibold">Themes visitors can pick</p>
                <div className="flex flex-wrap gap-2">
                  {themes.map((t) => {
                    const on = a.visitorThemeIds.includes(t.id);
                    return <button key={t.id} type="button" aria-pressed={on} className="chip" onClick={() => update((d) => { const l = d.appearance.visitorThemeIds; d.appearance.visitorThemeIds = on ? l.filter((x) => x !== t.id) : [...l, t.id]; })}>{t.name}</button>;
                  })}
                </div>
              </div>
            ) : null}
            <Toggle label="Follow the visitor's dark mode" checked={a.followSystem} onChange={(v) => update((d) => { d.appearance.followSystem = v; })} hint="If their device is in dark mode and the default theme is light, use the dark theme below instead (unless they picked one themselves)." />
            {a.followSystem ? <SelectField label="Dark theme" value={a.darkThemeId} options={themes.filter((t) => t.mode === "dark").map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => update((d) => { d.appearance.darkThemeId = v; })} /> : null}
          </div>
        </Card>

        <Card title="Type & shape">
          <Grid>
            <SelectField<FontPreset> label="Fonts" value={a.fontPreset} options={[{ value: "manrope-fraunces", label: "Manrope + Fraunces (default)" }, { value: "inter-playfair", label: "Inter + Playfair Display" }, { value: "system", label: "System fonts (fastest)" }]} onChange={(v) => update((d) => { d.appearance.fontPreset = v; })} />
            <SelectField<RadiusPreset> label="Corner style" value={a.radius} options={[{ value: "sharp", label: "Sharp" }, { value: "soft", label: "Soft (default)" }, { value: "round", label: "Very round" }]} onChange={(v) => update((d) => { d.appearance.radius = v; })} />
          </Grid>
        </Card>

        <div>
          <h2 className="mb-3 text-lg font-bold text-primary">Your custom themes</h2>
          {a.customThemes.length === 0 ? (
            <Notice>None yet. Use “Customise” on any theme above to make an editable copy.</Notice>
          ) : (
            <div className="space-y-5">
              {a.customThemes.map((t, i) => (
                <Card key={t.id} title={t.name} actions={
                  <div className="flex gap-2">
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => update((d) => { d.appearance.themeId = t.id; })}><Eye /> Use as default</button>
                    <button type="button" className="btn btn--danger btn--sm" onClick={() => { if (window.confirm(`Delete theme “${t.name}”?`)) update((d) => { d.appearance.customThemes.splice(i, 1); d.appearance.visitorThemeIds = d.appearance.visitorThemeIds.filter((x) => x !== t.id); if (d.appearance.themeId === t.id) d.appearance.themeId = BUILTIN_THEMES[0]!.id; if (d.appearance.darkThemeId === t.id) d.appearance.darkThemeId = "oasis-night"; }); }}><Trash2 /> Delete</button>
                  </div>}>
                  <Grid>
                    <TextField label="Theme name" value={t.name} onChange={(v) => update((d) => { d.appearance.customThemes[i]!.name = v; })} />
                    <SelectField label="Light or dark?" value={t.mode} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} hint="Controls browser UI such as scrollbars and form controls." onChange={(v) => update((d) => { d.appearance.customThemes[i]!.mode = v; })} />
                  </Grid>
                  {["Surfaces", "Text", "Brand", "Lines", "Status"].map((group) => (
                    <div key={group} className="mt-5">
                      <p className="mb-2 text-xs font-bold text-muted-foreground">{group}</p>
                      <Grid cols={3}>
                        {THEME_COLOR_FIELDS.filter((f) => f.group === group).map((f) => (
                          <ColorField key={f.key} label={f.label} value={t.colors[f.key]} onChange={(v) => update((d) => { d.appearance.customThemes[i]!.colors[f.key] = v; })} />
                        ))}
                      </Grid>
                    </div>
                  ))}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
