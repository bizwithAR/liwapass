import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Database, ExternalLink, Layers, Palette, Store, Ticket } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { findTheme } from "@/config/themes";
import { Card, Notice, PageTitle } from "@/components/admin/fields";

export default function Dashboard() {
  const { config, mode } = useConfigStore();
  const theme = findTheme(config.appearance.themeId, config.appearance.customThemes);
  const stats = [
    { label: "Producers", value: config.producers.length, to: "/admin/producers", icon: Store },
    { label: "Categories", value: config.categories.length, to: "/admin/categories", icon: Layers },
    { label: "Rewards", value: config.rewards.length, to: "/admin/points", icon: Ticket },
    { label: "Themes", value: 8 + config.appearance.customThemes.length, to: "/admin/appearance", icon: Palette },
  ];
  const shortcuts = [
    { to: "/admin/producers", label: "Add or edit a producer" },
    { to: "/admin/home", label: "Change the home page text and images" },
    { to: "/admin/appearance", label: "Pick or build a theme" },
    { to: "/admin/effects", label: "Switch smooth scroll, liquid buttons, island" },
    { to: "/admin/points", label: "Print QR codes for producers" },
  ];

  return (
    <>
      <PageTitle title={`${config.site.name} admin`} description="Everything on the public site is controlled from here. No code changes needed." />

      {mode === "local" ? (
        <div className="mb-6">
          <Notice tone="warn">
            <strong>Local mode.</strong> Supabase isn't connected (the current project variables were not found when the site was built), so changes are saved in <em>this browser only</em>. Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> for the current project in Vercel and redeploy to publish to everyone. See <Link to="/admin/data" className="font-bold underline">Backup &amp; publish</Link>.
          </Notice>
        </div>
      ) : (
        <div className="mb-6"><Notice tone="ok"><Check className="me-1 inline h-4 w-4" /> <strong>Supabase connected.</strong> Press “Publish changes” and every visitor sees the update on their next visit.</Notice></div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, to, icon: I }) => (
          <Link key={label} to={to} className="card-surface group p-5 no-underline transition-colors hover:border-accent">
            <I className="h-5 w-5 text-accent" />
            <p className="mt-4 text-3xl font-bold tracking-tight text-primary">{value}</p>
            <p className="mt-1 flex items-center justify-between text-sm font-semibold text-muted-foreground">{label} <ArrowUpRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" /></p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Quick actions">
          <ul className="divide-y divide-border">
            {shortcuts.map((s) => (
              <li key={s.to}><Link to={s.to} className="flex items-center justify-between gap-3 py-3 text-sm font-semibold text-foreground no-underline hover:text-accent2">{s.label}<ArrowUpRight className="h-4 w-4 text-accent" /></Link></li>
            ))}
          </ul>
        </Card>
        <Card title="Right now">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Active theme</dt><dd className="font-bold">{theme.name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Smooth scroll</dt><dd className="font-bold">{config.effects.smoothScroll.enabled ? "On" : "Off"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Liquid metal buttons</dt><dd className="font-bold">{config.effects.liquidButtons.enabled ? `On · ${config.effects.liquidButtons.metal}` : "Off"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Morph island</dt><dd className="font-bold">{config.effects.island.enabled ? `On · ${config.effects.island.position}` : "Off"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Storage</dt><dd className="flex items-center gap-1.5 font-bold"><Database className="h-4 w-4" />{mode === "cloud" ? "Supabase" : "This browser"}</dd></div>
          </dl>
          <Link to="/" className="btn btn--outline btn--sm mt-5"><ExternalLink /> Open site</Link>
        </Card>
      </div>
    </>
  );
}
