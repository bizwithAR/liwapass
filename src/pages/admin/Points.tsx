import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Plus, Printer } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { Card, Grid, ItemShell, Notice, NumberField, PageTitle, TextField } from "@/components/admin/fields";
import { qrPayloadFor } from "@/lib/checkins";
import { getJudgeDemoQrPayload } from "@/lib/demoCheckIn";
import { moveItem, uid } from "@/lib/utils";

function QrTile({ name, location, payload }: { name: string; location: string; payload: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(payload, { margin: 1, width: 360, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } }).then((u) => live && setSrc(u));
    return () => { live = false; };
  }, [payload]);
  return (
    <figure className="break-inside-avoid rounded-[var(--radius-3)] border border-border bg-white p-4 text-center text-black">
      {src ? <img src={src} alt={`QR code for ${name}`} className="mx-auto h-44 w-44" /> : <div className="mx-auto h-44 w-44" />}
      <figcaption className="mt-2 text-sm font-bold">{name}</figcaption>
      <p className="text-xs text-neutral-600">{location}</p>
      <a download={`qr-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`} href={src} className="no-print mt-2 inline-block text-xs font-bold underline">Download PNG</a>
    </figure>
  );
}

function JudgeDemoQrTile() {
  const [payload, setPayload] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void getJudgeDemoQrPayload()
      .then((code) => { if (active) setPayload(code); })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Could not load the judge demo QR."); });
    return () => { active = false; };
  }, []);
  if (error) return <Notice tone="warn">{error}</Notice>;
  if (!payload) return <p className="text-sm text-muted-foreground">Loading the protected demo QR…</p>;
  return <QrTile name="Liwa Pass Judge Demo Producer" location="Demo location · +10 Liwa Points once per account" payload={payload} />;
}

export default function Points() {
  const { config, update } = useConfigStore();
  const p = config.points;
  const producers = config.producers.filter((x) => x.published);
  return (
    <>
      <PageTitle title="Points, rewards & QR" description="How many points a visit is worth, what visitors can earn, and the QR codes producers display." />
      <div className="space-y-6">
        <Card title="Points rules">
          <Grid cols={2}>
            <NumberField label="Points per check-in" min={1} value={p.checkInPoints} onChange={(v) => update((d) => { d.points.checkInPoints = v; })} />
            <NumberField label="Days before the same place counts again" min={1} value={p.windowDays} onChange={(v) => update((d) => { d.points.windowDays = v; })} />
          </Grid>
          <div className="mt-4"><Notice tone="ok">Points are recorded by a database function after a signed-in visitor scans a published producer code. Client-side simulation and starting credits are disabled.</Notice></div>
          <div className="mt-4"><Notice tone="warn">The current QR payload identifies a published location but does not independently prove physical presence. Use an additional server-verifiable or rotating token before relying on check-ins for high-value rewards.</Notice></div>
        </Card>

        <Card title="Rewards" actions={<button className="btn btn--primary btn--sm" onClick={() => update((d) => { d.rewards.push({ id: uid("r"), title: "New reward", description: "", points: 500 }); })}><Plus /> Add</button>}>
          <div className="space-y-3">
            {config.rewards.map((r, i) => (
              <ItemShell key={r.id} index={i} count={config.rewards.length} title={r.title} subtitle={`${r.points} points`} onMove={(to) => update((d) => { d.rewards = moveItem(d.rewards, i, to); })} onDelete={() => update((d) => { d.rewards.splice(i, 1); })}>
                <TextField label="Title" value={r.title} onChange={(v) => update((d) => { d.rewards[i]!.title = v; })} />
                <TextField label="Description" multiline rows={2} value={r.description} onChange={(v) => update((d) => { d.rewards[i]!.description = v; })} />
                <NumberField label="Points needed" min={1} value={r.points} onChange={(v) => update((d) => { d.rewards[i]!.points = v; })} />
              </ItemShell>
            ))}
          </div>
        </Card>

        <Card title="Judge demo QR" description="A dedicated demonstration code. No real producer or partner business is used.">
          <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <p className="max-w-lg text-sm leading-6 text-muted-foreground">Display this code on one screen, then open the Liwa Pass scanner on another device. A signed-in visitor can record the demo check-in and receive exactly 10 Liwa Points once per account.</p>
            <JudgeDemoQrTile />
          </div>
        </Card>

        <Card title="Producer QR codes" description="Print these and display one at each producer. Scanning opens the check-in flow. Codes stay valid as long as the producer exists, even if you rename it."
          actions={<button className="btn btn--outline btn--sm no-print" onClick={() => window.print()}><Printer /> Print</button>}>
          {producers.length === 0 ? <p className="text-sm text-muted-foreground">Publish a producer to generate its code.</p> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
              {producers.map((x) => <QrTile key={x.id} name={x.name} location={x.location} payload={qrPayloadFor(x)} />)}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
