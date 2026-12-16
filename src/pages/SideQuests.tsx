import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Clock3, Compass, LockKeyhole, MapPin, RefreshCw, ShieldCheck, Sparkles, Star, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Page } from "@/components/Page";
import { Badge, EmptyState } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import { useVisitorAuth } from "@/lib/visitorAuth";
import { completeSideQuest, loadSideQuestSnapshot, type SideQuest, type SideQuestSnapshot } from "@/lib/sideQuests";

const blankSnapshot: SideQuestSnapshot = {
  quests: [], levels: [], stamps: [], badges: [], completions: [], xpActivity: [], earnedStamps: [], earnedBadges: [], checkIns: [],
};

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function StampArtwork({ artKey, locked = false }: { artKey: string; locked?: boolean }) {
  const shared = "fill-none stroke-[#6f4936]";
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={`h-full w-full transition-opacity ${locked ? "opacity-40 grayscale" : ""}`}>
      <circle cx="60" cy="60" r="54" fill="#eadcc7" stroke="#a76848" strokeWidth="2" strokeDasharray="2 4" />
      <circle cx="60" cy="60" r="45" fill="#f7f0e4" stroke="#b77955" strokeWidth="1.5" />
      <path d="M60 14v10M60 96v10M14 60h10M96 60h10" stroke="#a76848" strokeWidth="2" />
      {artKey === "dunes" ? <g className={shared} strokeWidth="2.2"><circle cx="78" cy="38" r="8" fill="#d8a45f" stroke="none" /><path d="M24 76q16-20 34-3 13-17 38-2M24 87q23-14 43-2 15-10 29-4" /><path d="M40 55l7-8 7 8m17 4 6-8 6 8" strokeWidth="1.5" /></g> : null}
      {artKey === "heritage" ? <g className={shared} strokeWidth="2.2"><path d="M34 84V57a26 26 0 0 1 52 0v27M43 84V58a17 17 0 0 1 34 0v26M54 84V61a6 6 0 0 1 12 0v23" /><path d="M29 85h62M60 35v9" /></g> : null}
      {artKey === "flavours" ? <g className={shared} strokeWidth="2"><path d="M60 36 72 43v14l-12 7-12-7V43zM39 64l10 6v12l-10 6-10-6V70zM81 64l10 6v12l-10 6-10-6V70z" fill="#e6c899" /><path d="M53 47h14M60 40v9M34 75h10M39 70v10M76 75h10M81 70v10" strokeWidth="1.5" /></g> : null}
      {artKey === "nature" ? <g className={shared} strokeWidth="2.2"><path d="M60 82V55m0 4Q37 55 34 37q20 0 26 18m0 4q21-2 26-22-19 1-26 18m-1-7q-4-20 11-29 6 17-9 29" /><path d="M35 84h50M43 90h34" /></g> : null}
      {artKey === "community" ? <g className={shared} strokeWidth="2.2"><circle cx="60" cy="39" r="9" fill="#e6c899" /><circle cx="39" cy="73" r="8" fill="#e6c899" /><circle cx="81" cy="73" r="8" fill="#e6c899" /><path d="M54 47 44 65m22-18 10 18M48 75h24" /></g> : null}
      {artKey === "hidden-gem" ? <g className={shared} strokeWidth="2"><path d="m60 32 7 18 19 1-15 12 5 19-16-11-16 11 5-19-15-12 19-1z" fill="#e6c899" /><circle cx="60" cy="60" r="3" fill="#6f4936" /></g> : null}
      {artKey === "compass" ? <g className={shared} strokeWidth="2"><circle cx="60" cy="60" r="24" /><path d="m60 39 7 21-7 21-7-21z" fill="#d7ae75" /><path d="M60 28v8m0 48v8M28 60h8m48 0h8" /></g> : null}
      {artKey === "paths" ? <g className={shared} strokeWidth="2.2"><path d="M35 82V55m0 0-7 8m7-8 7 8M60 82V43m0 0-7 8m7-8 7 8M85 82V55m0 0-7 8m7-8 7 8" /><path d="M26 87h68" /></g> : null}
      {artKey === "laurel" ? <g className={shared} strokeWidth="2"><path d="M38 79q-18-16-8-39 8 4 10 14 4-14 15-18 5 16-3 26m30 17q18-16 8-39-8 4-10 14-4-14-15-18-5 16 3 26" /><path d="m60 37 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#d7ae75" /></g> : null}
    </svg>
  );
}

function QuestCard({
  quest,
  completedAt,
  matchingCheckIn,
  signedIn,
  busy,
  onComplete,
}: {
  quest: SideQuest;
  completedAt?: string;
  matchingCheckIn?: { id: string; checkedInAt: string };
  signedIn: boolean;
  busy: boolean;
  onComplete: (quest: SideQuest, checkInId: string) => void;
}) {
  const completed = Boolean(completedAt);
  return (
    <article className="overflow-hidden rounded-[var(--radius-4)] border border-border bg-card shadow-[var(--shadow-card)]">
      <div className="grid gap-0 md:grid-cols-[1fr_auto]">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={completed ? "success" : "soft"}>{quest.category}</Badge>
            <span className="text-xs font-semibold text-muted-foreground">{quest.difficulty}</span>
          </div>
          <h3 className="mt-4 text-2xl font-semibold tracking-[-0.035em] text-primary">{quest.title}</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{quest.description}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-accent" /> About {quest.estimatedMinutes} min</span>
            <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-accent2" /> +{quest.xpReward} Explorer XP</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-accent" /> {quest.businessName}</span>
          </div>
          <p className="mt-5 border-s-2 border-accent/50 ps-3 text-sm leading-6 text-primary">{quest.requirementText}</p>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">The existing check-in record is used only as visit proof. Side Quest completion awards Explorer XP only; it does not award or spend Liwa Points.</p>
          <Link to={`/businesses/${quest.businessId}`} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent2 no-underline hover:underline">
            Business listing <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
        <aside className="flex min-w-56 flex-col justify-center gap-3 border-t border-border bg-secondary/50 p-5 md:border-s md:border-t-0 sm:p-7">
          {completed ? (
            <>
              <Badge variant="success"><Check className="h-3.5 w-3.5" /> Completed</Badge>
              <p className="text-sm text-muted-foreground">Verified {dateLabel(completedAt!)}</p>
              <p className="text-sm font-bold text-primary">Explorer XP recorded</p>
            </>
          ) : !signedIn ? (
            <>
              <p className="text-sm font-semibold text-primary">Sign in to track this discovery.</p>
              <Button to="/profile" variant="outline">Open your account <ArrowRight /></Button>
            </>
          ) : matchingCheckIn ? (
            <>
              <Badge variant="soft"><ShieldCheck className="h-3.5 w-3.5" /> Visit verified</Badge>
              <p className="text-xs text-muted-foreground">Check-in on {dateLabel(matchingCheckIn.checkedInAt)}</p>
              <Button onClick={() => onComplete(quest, matchingCheckIn.id)} disabled={busy}>
                {busy ? <RefreshCw className="animate-spin" /> : <Sparkles />}
                {busy ? "Recording…" : `Claim +${quest.xpReward} XP`}
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-primary">A verified partner visit is needed.</p>
              <p className="text-xs leading-5 text-muted-foreground">Use the existing scanner at the partner location, then return here. The scanner itself remains unchanged.</p>
              <Button to="/scan" variant="outline">Open existing scanner <ArrowRight /></Button>
            </>
          )}
        </aside>
      </div>
    </article>
  );
}

export default function SideQuests() {
  const { user } = useVisitorAuth();
  const [snapshot, setSnapshot] = useState<SideQuestSnapshot>(blankSnapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyQuestId, setBusyQuestId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCompleted, setShowCompleted] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void loadSideQuestSnapshot(user?.id).then((data) => {
      if (active) setSnapshot(data);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : "Side Quest data could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [user?.id]);

  const completedByQuest = useMemo(() => new Map(snapshot.completions.map((item) => [item.questId, item.completedAt])), [snapshot.completions]);
  const earnedStampDates = useMemo(() => new Map(snapshot.earnedStamps.map((item) => [item.id, item.earnedAt])), [snapshot.earnedStamps]);
  const earnedBadgeDates = useMemo(() => new Map(snapshot.earnedBadges.map((item) => [item.id, item.earnedAt])), [snapshot.earnedBadges]);
  const totalXp = snapshot.xpActivity.reduce((sum, item) => sum + item.xpAmount, 0);
  const currentLevel = [...snapshot.levels].reverse().find((item) => item.xpRequired <= totalXp) ?? snapshot.levels[0] ?? { level: 1, title: "New Explorer", xpRequired: 0 };
  const nextLevel = snapshot.levels.find((item) => item.level > currentLevel.level);
  const levelProgress = nextLevel
    ? Math.max(0, Math.min(100, ((totalXp - currentLevel.xpRequired) / Math.max(1, nextLevel.xpRequired - currentLevel.xpRequired)) * 100))
    : 100;
  const categories = useMemo(() => ["All", ...new Set(snapshot.quests.map((quest) => quest.category))], [snapshot.quests]);
  const visibleQuests = snapshot.quests.filter((quest) => {
    const completed = completedByQuest.has(quest.id);
    return (selectedCategory === "All" || quest.category === selectedCategory) && (showCompleted ? completed : !completed);
  });
  const questById = useMemo(() => new Map(snapshot.quests.map((quest) => [quest.id, quest])), [snapshot.quests]);

  async function claim(quest: SideQuest, checkInId: string) {
    setBusyQuestId(quest.id);
    setNotice("");
    setError("");
    try {
      const result = await completeSideQuest(quest.id, checkInId);
      const next = await loadSideQuestSnapshot(user?.id);
      setSnapshot(next);
      setNotice(result.xpAwarded > 0
        ? `Quest complete — ${result.xpAwarded} Explorer XP earned. Your new total is ${result.totalXp} XP.`
        : "This Side Quest was already recorded; no duplicate XP was awarded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The server could not verify this Side Quest.");
    } finally {
      setBusyQuestId("");
    }
  }

  return (
    <Page title="Side Quests">
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:px-10 lg:pb-24">
        <div className="mb-8 max-w-3xl">
          <p className="eyebrow">A SMALLER WAY TO WANDER</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.045em] text-primary sm:text-6xl">Side Quests</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">Short, optional discoveries sit alongside your main Liwa Pass journey. Each completed visit adds to a separate explorer record—not your wallet.</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="rounded-[var(--radius-4)] border border-border bg-secondary/65 p-5 sm:p-7" aria-labelledby="explorer-title">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-[0.12em] text-accent2">YOUR EXPLORER JOURNAL</p>
                <h2 id="explorer-title" className="mt-2 text-2xl font-semibold text-primary">{currentLevel.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Level {currentLevel.level} · {totalXp} Explorer XP</p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card text-accent2"><Compass className="h-6 w-6" /></span>
            </div>
            <div className="mt-6" aria-label={nextLevel ? `${totalXp} of ${nextLevel.xpRequired} XP toward level ${nextLevel.level}` : "Maximum configured level reached"}>
              <div className="mb-2 flex justify-between gap-4 text-xs font-semibold text-muted-foreground">
                <span>{nextLevel ? `${nextLevel.xpRequired - totalXp} XP to Level ${nextLevel.level}` : "Top level reached"}</span>
                <span>{nextLevel ? `${totalXp} / ${nextLevel.xpRequired} XP` : "Journey continues"}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-card"><div className="h-full rounded-full bg-accent2 transition-[width] duration-500" style={{ width: `${levelProgress}%` }} /></div>
            </div>
            {!user ? <p className="mt-4 text-sm text-muted-foreground">Your progress is private to your account. <Link className="font-bold text-accent2" to="/profile">Sign in or create an account</Link> to save XP, stamps and badges.</p> : null}
          </section>
          <aside className="rounded-[var(--radius-4)] border border-border bg-card p-5 sm:p-7">
            <div className="flex gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent2" /><div><h2 className="font-semibold text-primary">A separate progression track</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Explorer XP, levels, stamps and badges do not equal Liwa Points. Side Quests do not award or spend wallet points, unlock rewards, or call redemption functions.</p></div></div>
            <Link to="/pass" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent2 no-underline hover:underline">Open My Pass separately <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link>
          </aside>
        </div>

        {notice ? <p className="mt-5 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm font-semibold text-primary" role="status">{notice}</p> : null}
        {error ? <p className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-primary" role="alert">{error}</p> : null}

        <section className="mt-14" aria-labelledby="quests-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">OPTIONAL DISCOVERIES</p><h2 id="quests-title" className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">{showCompleted ? "Completed quests" : "Choose a small adventure"}</h2></div>
            <div className="flex gap-2">
              <Button size="sm" variant={!showCompleted ? "secondary" : "ghost"} aria-pressed={!showCompleted} onClick={() => setShowCompleted(false)}>Available</Button>
              <Button size="sm" variant={showCompleted ? "secondary" : "ghost"} aria-pressed={showCompleted} onClick={() => setShowCompleted(true)}>Completed</Button>
            </div>
          </div>

          {categories.length > 1 ? <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter Side Quests by category">
            {categories.map((category) => <Button key={category} size="sm" variant={selectedCategory === category ? "primary" : "outline"} aria-pressed={selectedCategory === category} onClick={() => setSelectedCategory(category)}>{category}</Button>)}
          </div> : null}

          <div className="mt-6 space-y-4">
            {loading ? <div className="rounded-[var(--radius-4)] border border-border bg-card p-8 text-sm text-muted-foreground" role="status">Loading verified Side Quests…</div> : null}
            {!loading && visibleQuests.map((quest) => {
              const checkIn = snapshot.checkIns.find((item) => item.businessId === quest.businessId || item.locationId === `biz:${quest.businessId}`);
              return <QuestCard key={quest.id} quest={quest} completedAt={completedByQuest.get(quest.id)}
                matchingCheckIn={checkIn ? { id: checkIn.id, checkedInAt: checkIn.checkedInAt } : undefined}
                signedIn={Boolean(user)} busy={busyQuestId === quest.id} onComplete={(selected, id) => { void claim(selected, id); }} />;
            })}
            {!loading && visibleQuests.length === 0 && !error ? (
              <EmptyState icon={<Compass className="h-6 w-6" />} title={showCompleted ? "No completed Side Quests yet" : snapshot.quests.length ? "No quests in this view" : "No verified Side Quests available yet"}
                text={snapshot.quests.length ? "Try another category or return when you have a verified visit to record." : "New quests appear when an active listed partner has a working Liwa Pass QR check-in. No fictional destinations are shown here."} />
            ) : null}
          </div>
        </section>

        <section className="mt-16" aria-labelledby="stamps-title">
          <div className="flex items-end justify-between gap-4"><div><p className="eyebrow">COLLECTED ALONG THE WAY</p><h2 id="stamps-title" className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">Passport stamps</h2></div><span className="text-sm font-semibold text-muted-foreground">{snapshot.earnedStamps.length} / {snapshot.stamps.length} earned</span></div>
          {snapshot.stamps.length ? <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {snapshot.stamps.map((stamp) => {
              const earnedAt = earnedStampDates.get(stamp.id);
              return <article key={stamp.id} className="rounded-[var(--radius-3)] border border-border bg-card p-4 text-center">
                <div className="mx-auto h-24 w-24"><StampArtwork artKey={stamp.artKey} locked={!earnedAt} /></div>
                <h3 className="mt-3 text-sm font-bold text-primary">{stamp.name}</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{stamp.description}</p>
                <p className="mt-2 inline-flex items-center gap-1 text-[0.68rem] font-bold uppercase tracking-wider text-accent2">{earnedAt ? <><Check className="h-3 w-3" /> Earned {dateLabel(earnedAt)}</> : <><LockKeyhole className="h-3 w-3" /> Locked</>}</p>
              </article>;
            })}
          </div> : <p className="mt-5 text-sm text-muted-foreground">Stamps will appear here when definitions are available.</p>}
        </section>

        <section className="mt-16" aria-labelledby="badges-title">
          <div className="flex items-end justify-between gap-4"><div><p className="eyebrow">MILESTONES, NOT REWARDS</p><h2 id="badges-title" className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">Badges &amp; achievements</h2></div><span className="text-sm font-semibold text-muted-foreground">{snapshot.earnedBadges.length} / {snapshot.badges.length} earned</span></div>
          {snapshot.badges.length ? <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {snapshot.badges.map((badge) => {
              const earnedAt = earnedBadgeDates.get(badge.id);
              return <article key={badge.id} className="flex items-center gap-4 rounded-[var(--radius-3)] border border-border bg-card p-4">
                <div className="h-16 w-16 shrink-0"><StampArtwork artKey={badge.artKey} locked={!earnedAt} /></div>
                <div className="min-w-0"><h3 className="font-bold text-primary">{badge.name}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{badge.description}</p><p className="mt-2 text-[0.68rem] font-bold uppercase tracking-wider text-accent2">{earnedAt ? `Earned ${dateLabel(earnedAt)}` : "Locked achievement"}</p></div>
              </article>;
            })}
          </div> : <p className="mt-5 text-sm text-muted-foreground">Achievements will appear here when definitions are available.</p>}
        </section>

        <section className="mt-16" aria-labelledby="xp-history-title">
          <div className="flex items-end justify-between gap-4"><div><p className="eyebrow">YOUR SEPARATE XP LEDGER</p><h2 id="xp-history-title" className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-primary">Explorer activity</h2></div><span className="text-sm font-semibold text-muted-foreground">{totalXp} XP total</span></div>
          {snapshot.xpActivity.length ? <div className="mt-6 divide-y divide-border rounded-[var(--radius-4)] border border-border bg-card px-5 shadow-[var(--shadow-card)]">
            {snapshot.xpActivity.map((activity) => <div key={activity.id} className="flex items-center justify-between gap-4 py-4"><div className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-accent2"><Sparkles className="h-4 w-4" /></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-primary">{questById.get(activity.questId)?.title ?? "Side Quest"}</p><p className="text-xs text-muted-foreground">{dateLabel(activity.createdAt)}</p></div></div><strong className="shrink-0 text-sm text-accent2">+{activity.xpAmount} XP</strong></div>)}
          </div> : <EmptyState icon={<Star className="h-6 w-6" />} title="Your first XP is waiting" text={user ? "Complete a verified Side Quest to start your separate Explorer XP history." : "Sign in and complete a verified Side Quest to save XP activity to your account."} />}
        </section>

        <div className="mt-12 rounded-[var(--radius-4)] border border-border bg-secondary/45 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
          <div className="flex items-start gap-3"><Trophy className="mt-0.5 h-5 w-5 shrink-0 text-accent2" /><p className="text-sm leading-6 text-muted-foreground"><strong className="text-primary">Your progress stays yours.</strong> Completions, XP history, stamps and badges are stored under your signed-in visitor account. Quest verification and XP awards are checked by Supabase.</p></div>
          <Link to="/profile" className="mt-4 inline-flex shrink-0 items-center gap-1 text-sm font-bold text-accent2 no-underline hover:underline sm:mt-0">Account settings <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link>
        </div>
      </section>
    </Page>
  );
}
