import { useConfigStore } from "@/config/store";
import { Card, Grid, IconSelect, ImageField, PageTitle, TextField, Toggle } from "@/components/admin/fields";

export default function Branding() {
  const { config, update } = useConfigStore();
  const s = config.site;
  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => update((d) => { d.site[k] = v; });
  return (
    <>
      <PageTitle title="Branding & SEO" description="Your name, logo, footer and the text search engines and link previews show." />
      <div className="space-y-6">
        <Card title="Identity">
          <Grid>
            <TextField label="Site name" value={s.name} onChange={(v) => set("name", v)} />
            <TextField label="Tagline" value={s.tagline} onChange={(v) => set("tagline", v)} hint="Shown under the name on larger screens." />
            <TextField label="Region / location line" value={s.region} onChange={(v) => set("region", v)} hint="Shown under the home search box." />
            <TextField label="Contact email" type="email" value={s.contactEmail} onChange={(v) => set("contactEmail", v)} hint="Used by “Enquire” buttons when a producer has no email of its own." />
          </Grid>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ImageField label="Logo image" value={s.logoUrl} onChange={(v) => set("logoUrl", v)} hint="Square works best. Also used as the browser tab icon." />
            <IconSelect label="Logo icon (when no image)" value={s.logoIcon} onChange={(v) => set("logoIcon", v)} />
          </div>
        </Card>
        <Card title="Search & sharing" description="Used for the page description. Note: link previews on social media read the file index.html, so edit its <title> and <meta> tags too if you need exact previews.">
          <TextField label="Meta description" multiline rows={2} value={s.metaDescription} onChange={(v) => set("metaDescription", v)} />
        </Card>
        <Card title="Footer & labels">
          <Grid>
            <TextField label="Footer left" value={s.footerLeft} onChange={(v) => set("footerLeft", v)} />
            <TextField label="Footer right" value={s.footerRight} onChange={(v) => set("footerRight", v)} />
          </Grid>
          <div className="mt-4 space-y-3">
            <Toggle label="Show “demo content” badges" checked={s.showDemoBadges} onChange={(v) => set("showDemoBadges", v)} hint="Turn off when the listings are real." />
            {s.showDemoBadges ? <TextField label="Badge text" value={s.demoBadgeText} onChange={(v) => set("demoBadgeText", v)} /> : null}
            <Toggle label="Show an Admin link in the footer" checked={s.showAdminLink} onChange={(v) => set("showAdminLink", v)} hint="Off by default. The admin is always available at /admin." />
          </div>
        </Card>
      </div>
    </>
  );
}
