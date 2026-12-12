import { useConfigStore } from "@/config/store";
import { Card, Grid, NumberField, PageTitle, SelectField, Toggle } from "@/components/admin/fields";
import type { MetalStyle } from "@/config/types";
import { Button } from "@/components/ui/Button";
import { useTheme } from "@/components/Runtime";
import { themeToCssVars } from "@/config/themes";

const METALS: { value: MetalStyle; label: string }[] = [
  { value: "gold", label: "Liquid gold" },
  { value: "silver", label: "Silver" },
  { value: "chrome", label: "Chrome" },
  { value: "copper", label: "Copper" },
  { value: "theme", label: "Match the theme's primary colour" },
  { value: "glass", label: "Liquid glass (tinted, translucent)" },
];

export default function Effects() {
  const { config, update } = useConfigStore();
  const { theme } = useTheme();
  const e = config.effects;
  return (
    <>
      <PageTitle title="Effects" description="Motion and interaction. Visitors who set “reduce motion” on their device automatically get a calmer version." />
      <div className="space-y-6">
        <Card title="Smooth scrolling (Lenis)">
          <div className="space-y-4">
            <Toggle label="Enable smooth scrolling" checked={e.smoothScroll.enabled} onChange={(v) => update((d) => { d.effects.smoothScroll.enabled = v; })} hint="Inertia-style scrolling for mouse wheels and trackpads. Phones keep their native scrolling." />
            {e.smoothScroll.enabled ? (
              <Grid>
                <NumberField label="Smoothness (seconds)" min={0.4} max={2.5} step={0.05} value={e.smoothScroll.duration} onChange={(v) => update((d) => { d.effects.smoothScroll.duration = v; })} hint="Higher feels floatier. 1.1 is a good default." />
                <NumberField label="Wheel speed" min={0.4} max={2.5} step={0.1} value={e.smoothScroll.wheelMultiplier} onChange={(v) => update((d) => { d.effects.smoothScroll.wheelMultiplier = v; })} />
              </Grid>
            ) : null}
          </div>
        </Card>

        <Card title="Liquid metal & glass buttons" description="Main buttons get a flowing metal finish (or tinted liquid glass) that reacts to the cursor or finger.">
          <div className="space-y-4">
            <Toggle label="Enable liquid buttons" checked={e.liquidButtons.enabled} onChange={(v) => update((d) => { d.effects.liquidButtons.enabled = v; })} />
            {e.liquidButtons.enabled ? (
              <>
                <Grid>
                  <SelectField label="Finish" value={e.liquidButtons.metal} options={METALS} onChange={(v) => update((d) => { d.effects.liquidButtons.metal = v; })} />
                  <NumberField label="Flow loop (seconds)" min={3} max={30} step={1} value={e.liquidButtons.speed} onChange={(v) => update((d) => { d.effects.liquidButtons.speed = v; })} hint="Lower is faster." />
                </Grid>
                <div className="rounded-[var(--radius-3)] border border-border p-5" data-liquid-preview style={{ ...themeToCssVars(theme), background: "linear-gradient(135deg, var(--background), var(--secondary))", color: "var(--foreground)" }}>
                  <p className="mb-3 text-xs font-bold" style={{ color: "var(--muted-foreground)" }}>Preview with your current theme (hover or touch)</p>
                  <div className="flex flex-wrap gap-3">
                    <Button live>Primary button</Button>
                    <Button pill size="lg">Large pill</Button>
                    <Button size="sm">Small</Button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </Card>

        <Card title="Morph island navigation" description="A floating pill that morphs between a compact current-page chip, the full menu, and short notifications such as “+50 points”.">
          <div className="space-y-4">
            <Toggle label="Enable the island" checked={e.island.enabled} onChange={(v) => update((d) => { d.effects.island.enabled = v; })} hint="When off, a simple bottom tab bar is used instead." />
            {e.island.enabled ? (
              <>
                <Grid>
                  <SelectField label="Position" value={e.island.position} options={[{ value: "bottom", label: "Bottom (easy thumb reach)" }, { value: "top", label: "Top (like a phone's Dynamic Island)" }]} onChange={(v) => update((d) => { d.effects.island.position = v; })} />
                  <SelectField label="On laptops / desktops" value={e.island.desktopMode} options={[{ value: "expanded", label: "Always show the full menu" }, { value: "compact", label: "Compact, expands on click" }]} onChange={(v) => update((d) => { d.effects.island.desktopMode = v; })} />
                </Grid>
                <SelectField label="Look" value={e.island.style} options={[{ value: "solid", label: "Solid" }, { value: "glass", label: "Liquid glass (frosted, translucent)" }]} onChange={(v) => update((d) => { d.effects.island.style = v; })} />
                <Toggle label="Show notifications in the island" checked={e.island.notifications} onChange={(v) => update((d) => { d.effects.island.notifications = v; })} hint="For example after a successful check-in." />
                <p className="text-xs text-muted-foreground">Choose which pages appear in the island under Navigation.</p>
              </>
            ) : null}
          </div>
        </Card>

        <Card title="Page animation">
          <Toggle label="Reveal sections as you scroll" checked={e.reveal} onChange={(v) => update((d) => { d.effects.reveal = v; })} hint="Also controls the short entrance animation on the home hero." />
        </Card>
      </div>
    </>
  );
}
