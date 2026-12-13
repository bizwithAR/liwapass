import { useEffect, useState } from "react";
import { ChevronRight, Gift, History, Lock, Ticket } from "lucide-react";
import { Page } from "@/components/Page";
import { Badge } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import { useConfig } from "@/config/store";
import { pointsTotal, readCheckIns, type CheckIn } from "@/lib/checkins";
import { formatDate } from "@/lib/utils";

export default function Pass() {
  const config = useConfig();
  const copy = config.pages["pass"]!;
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  useEffect(() => setCheckIns(readCheckIns()), []);
  const total = pointsTotal(checkIns, config);
  const rewards = [...config.rewards].sort((a, b) => a.points - b.points);
  const next = rewards.find((r) => r.points > total);

  return (
    <Page title="My Pass">
      <section className="mx-auto max-w-3xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:pb-24">
        <Badge><Ticket className="h-3 w-3" /> {copy["badge"]}</Badge>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">{copy["text"]}</p>

        <div className="metal-surface metal-surface--always mt-9 rounded-[var(--radius-hero)] p-6 sm:p-8" style={{ ["--metal-speed" as string]: "14s" }}>
          <p className="text-xs font-bold opacity-70">Liwa Points</p>
          <p className="mt-2 text-6xl font-semibold tracking-[-0.06em] sm:text-7xl">{total}</p>
          <p className="mt-4 text-sm font-semibold opacity-80">
            {next ? `${next.points - total} points to “${next.title}”` : rewards.length ? "You have unlocked every reward." : `${checkIns.length} check-ins so far`}
          </p>
        </div>

        {rewards.length ? (
          <div className="mt-10">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-primary"><Gift className="h-5 w-5 text-accent" /> Rewards</h2>
            <ul className="mt-4 grid gap-3">
              {rewards.map((r) => {
                const unlocked = total >= r.points;
                const pct = Math.min(100, Math.round((total / r.points) * 100));
                return (
                  <li key={r.id} className="card-surface p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-primary">{r.title}</p>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">{r.description}</p>
                      </div>
                      <span className={unlocked ? "badge badge--success" : "badge badge--outline"}>{unlocked ? "Unlocked" : <><Lock className="h-3 w-3" /> {r.points}</>}</span>
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${r.title} progress`}>
                      <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        <div className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-primary">Recent check-ins</h2>
            <Button to="/check-ins" variant="ghost" size="sm">All history <ChevronRight className="rtl:rotate-180" /></Button>
          </div>
          {checkIns.length ? (
            <ul className="card-surface mt-4 divide-y divide-border px-4">
              {checkIns.slice(0, 4).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-primary">{c.producerName}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(c.checkedInAt)}</p>
                  </div>
                  <span className="font-semibold text-success">+{c.points}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="card-surface mt-4 flex flex-col items-center gap-4 px-6 py-10 text-center">
              <History className="h-6 w-6 text-accent" />
              <p className="text-sm text-muted-foreground">No check-ins yet. Scan a producer's code to start collecting points.</p>
              <Button to="/scan">Open scanner</Button>
            </div>
          )}
        </div>
        {copy["note"] ? <p className="mt-8 text-xs leading-5 text-muted-foreground">{copy["note"]}</p> : null}
      </section>
    </Page>
  );
}
