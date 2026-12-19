import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ChevronRight, History, MapPin, QrCode, Sparkles } from "lucide-react";
import { BackLink, Page } from "@/components/Page";
import { Badge, EmptyState } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import { useConfig } from "@/config/store";
import { useVisitorAuth } from "@/lib/visitorAuth";
import { loadPassData, type PassData } from "@/lib/visitorData";
import { formatDate } from "@/lib/utils";

const EMPTY: PassData = { checkIns: [], transactions: [], total: 0 };
export default function CheckIns() {
  const config = useConfig();
  const copy = config.pages["checkIns"]!;
  const { user } = useVisitorAuth();
  const [data, setData] = useState<PassData>(EMPTY);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    if (!user) { setData(EMPTY); setError(""); return () => { active = false; }; }
    void loadPassData(user.id, config).then((next) => { if (active) setData(next); })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Could not load your history."); });
    return () => { active = false; };
  }, [user, config]);

  return (
    <Page title="Check-in history">
      <section className="mx-auto max-w-3xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:pb-24">
        <BackLink to="/pass">Back to My Pass</BackLink>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div><Badge><Sparkles className="h-3 w-3" /> {copy["badge"]}</Badge><h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">{copy["text"]}</p></div>
          <div className="rounded-2xl border border-accent/40 bg-highlight px-4 py-3 text-highlight-foreground sm:min-w-40"><p className="text-xs font-bold text-accent2">Points balance</p><p className="mt-1 text-2xl font-semibold tracking-[-0.04em]">{user ? data.total : 0} <span className="text-xs font-medium opacity-75">points</span></p></div>
        </div>

        {error ? <p className="mt-5 text-sm text-accent2" role="alert">{error}</p> : null}
        {!user ? <div className="card-surface mt-10 p-5"><p className="text-sm text-muted-foreground">Sign in to see account check-ins and points activity. Guest-device activity is not imported as account history.</p><Button className="mt-3" to="/profile">Sign in or create an account</Button></div> : null}
        {user && data.checkIns.length === 0 ? <div className="mt-10"><EmptyState icon={<History className="h-6 w-6" />} title={copy["emptyTitle"] ?? ""} text={copy["emptyText"]}><Button to="/scan"><QrCode /> Open scanner</Button></EmptyState></div> : null}
        {user && data.checkIns.length > 0 ? (
          <div className="mt-10 space-y-4">
            {data.checkIns.map((c) => (
              <article key={c.id} className="card-surface p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4"><div className="min-w-0"><Badge variant="success">{c.isDemo ? "Demo check-in" : "Check-in recorded"}</Badge><h2 className="mt-4 truncate text-xl font-semibold text-primary">{c.producerName}</h2><div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-accent" />{c.location}</span><span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-accent" />{formatDate(c.checkedInAt)}</span></div></div><div className="shrink-0 text-end"><p className="text-2xl font-semibold tracking-[-0.04em] text-success">+{c.points}</p><p className="text-xs font-bold text-muted-foreground">points</p></div></div>
                {c.producerSlug ? <div className="mt-5 flex justify-end border-t border-border pt-4"><Link to={`/producers/${c.producerSlug}`} className="link-underline inline-flex items-center gap-1 text-xs">View producer profile <ChevronRight className="h-4 w-4 rtl:rotate-180" /></Link></div> : null}
              </article>
            ))}
          </div>
        ) : null}
        {user && data.transactions.length ? <section className="mt-10" aria-label="Points history"><h2 className="text-xl font-semibold text-primary">Points history</h2><ol className="mt-4 space-y-3">{data.transactions.map((item) => <li key={item.id} className="card-surface flex items-center justify-between gap-4 p-4"><div><strong className="text-sm text-primary">{item.description}</strong><small className="mt-1 block text-xs text-muted-foreground">{formatDate(item.createdAt)}</small></div><b className={item.points > 0 ? "text-success" : "text-accent2"}>{item.points > 0 ? "+" : ""}{item.points}</b></li>)}</ol></section> : null}
        {user && copy["note"] ? <p className="mt-8 flex items-start gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-xs leading-5 text-muted-foreground"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{copy["note"]}</p> : null}
      </section>
    </Page>
  );
}
