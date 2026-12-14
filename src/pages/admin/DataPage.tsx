import { useRef, useState } from "react";
import { Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { useConfigStore, normalizeConfig } from "@/config/store";
import { Card, Notice, PageTitle } from "@/components/admin/fields";
import { downloadText } from "@/lib/utils";

export default function DataPage() {
  const { config, mode, replaceAll, resetToDefaults, clearLocal } = useConfigStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const json = JSON.stringify({ ...config, updatedAt: Date.now() }, null, 2);
  const kb = Math.round(new Blob([json]).size / 1024);

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.producers)) throw new Error("This doesn't look like a Liwa Pass config file.");
      replaceAll(normalizeConfig(parsed));
      setMsg({ ok: true, text: "Imported. Review the site, then save to keep it." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not read that file." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <>
      <PageTitle title="Backup & publish" description="Download your whole site setup as a backup, or restore one." />
      <div className="space-y-6">
        {msg ? <Notice tone={msg.ok ? "ok" : "warn"}>{msg.text}</Notice> : null}
        <Card title="Download / restore" description={`Your current setup is about ${kb} KB.`}>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn--primary btn--sm" onClick={() => downloadText("site-config.json", json)}><Download /> Download site-config.json</button>
            <button className="btn btn--outline btn--sm" onClick={() => fileRef.current?.click()}><Upload /> Import a file</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
          </div>
        </Card>

        {mode === "local" ? (
          <Card title="Supabase isn't connected">
            <p className="text-sm leading-6">Right now edits stay in this browser. Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> for the current project in your Vercel project and redeploy. Apply <code>supabase/schema.sql</code> in that project's SQL Editor first.</p>
            <p className="mt-3 text-xs text-muted-foreground">Alternative without Supabase: download <code>site-config.json</code> above, place it in the project's <code>public</code> folder and redeploy. Uploaded images are embedded in that file, so it can get large; image links keep it small.</p>
          </Card>
        ) : (
          <Card title="Stored in Supabase"><p className="text-sm leading-6">Your settings live in the <code>site_config</code> table and your pictures in the <code>site-assets</code> storage bucket of your Supabase project. Download a backup above now and then; it's your undo button for big changes.</p></Card>
        )}

        <Card title="Reset">
          <div className="flex flex-wrap gap-3">
            <button className="btn btn--danger btn--sm" onClick={() => { if (window.confirm("Replace everything with the original starter content? You can still discard before saving.")) { resetToDefaults(); setMsg({ ok: true, text: "Reset to the starter content. Save to keep it, or Discard to undo." }); } }}><RotateCcw /> Reset to starter content</button>
            {mode === "local" ? <button className="btn btn--danger btn--sm" onClick={() => { if (window.confirm("Remove all admin changes stored in this browser?")) { clearLocal(); setMsg({ ok: true, text: "Local changes removed." }); } }}><Trash2 /> Clear this browser's saved changes</button> : null}
          </div>
        </Card>
      </div>
    </>
  );
}
