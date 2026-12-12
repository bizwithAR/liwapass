import { useEffect, useState } from "react";
import { Check, Trash2, UserRound } from "lucide-react";
import { Page } from "@/components/Page";
import { Badge } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import { useTheme } from "@/components/Runtime";
import { useConfig } from "@/config/store";
import { clearCheckIns, pointsTotal, readCheckIns } from "@/lib/checkins";
import { safeLocalGet, safeLocalSet } from "@/lib/utils";

const NAME_KEY = "liwa:profile-name";

export default function Profile() {
  const config = useConfig();
  const copy = config.pages["profile"]!;
  const { themes, theme, setVisitorTheme, canChoose } = useTheme();
  const [name, setName] = useState(() => safeLocalGet(NAME_KEY) ?? "");
  const [count, setCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const items = readCheckIns();
    setCount(items.length);
    setTotal(pointsTotal(items, config));
  }, [config, cleared]);

  return (
    <Page title="Profile">
      <section className="mx-auto max-w-3xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:pb-24">
        <Badge><UserRound className="h-3 w-3" /> {copy["badge"]}</Badge>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{name ? `Hello, ${name}.` : copy["title"]}</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">{copy["text"]}</p>

        <div className="mt-8 grid grid-cols-2 gap-3">
          <div className="card-surface p-4"><p className="text-xs font-bold text-accent2">Points</p><p className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-primary">{total}</p></div>
          <div className="card-surface p-4"><p className="text-xs font-bold text-accent2">Check-ins</p><p className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-primary">{count}</p></div>
        </div>

        <div className="card-surface mt-5 p-5">
          <label htmlFor="pname" className="text-sm font-semibold text-primary">Your name</label>
          <input id="pname" className="field mt-2" value={name} maxLength={40} placeholder="Optional" onChange={(e) => { setName(e.target.value); safeLocalSet(NAME_KEY, e.target.value); }} />
          <p className="mt-2 text-xs text-muted-foreground">Saved on this device only.</p>
        </div>

        {canChoose ? (
          <div className="card-surface mt-5 p-5">
            <p className="text-sm font-semibold text-primary">Theme</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {themes.map((t) => (
                <button key={t.id} type="button" aria-pressed={t.id === theme.id} onClick={() => setVisitorTheme(t.id)} className="rounded-[var(--radius-3)] border border-border p-2 text-start transition-colors hover:border-accent aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent/40">
                  <span className="flex h-8 overflow-hidden rounded-[var(--radius-2)] border border-border">
                    {[t.colors.background, t.colors.card, t.colors.primary, t.colors.accent].map((c, i) => <span key={i} className="h-full flex-1" style={{ background: c }} />)}
                  </span>
                  <span className="mt-2 flex items-center justify-between text-xs font-bold text-primary">{t.name}{t.id === theme.id ? <Check className="h-3.5 w-3.5 text-accent" /> : null}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="card-surface mt-5 p-5">
          <p className="font-semibold text-primary">{copy["guestTitle"]}</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{copy["guestText"]}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button to="/scan">Open scanner</Button>
            <Button to="/check-ins" variant="outline">View history</Button>
            {count > 0 ? <Button variant="danger" onClick={() => { if (window.confirm("Delete all check-ins stored on this device?")) { clearCheckIns(); setCleared((v) => !v); } }}><Trash2 /> Clear check-ins</Button> : null}
          </div>
        </div>
      </section>
    </Page>
  );
}
