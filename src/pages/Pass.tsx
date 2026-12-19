import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, ChevronRight, Compass, Gift, History, Lock, MapPinned, QrCode, ScanLine, Ticket } from "lucide-react";
import { Page } from "@/components/Page";
import { Badge } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import { useConfig } from "@/config/store";
import { useVisitorAuth } from "@/lib/visitorAuth";
import { loadPartnerRewards, loadPassData, redeemSecureReward, type PassData } from "@/lib/visitorData";
import type { Reward } from "@/config/types";
import { formatDate } from "@/lib/utils";

const EMPTY: PassData = { checkIns: [], transactions: [], total: 0 };

export default function Pass() {
  const config = useConfig();
  const copy = config.pages["pass"]!;
  const { user } = useVisitorAuth();
  const [data, setData] = useState<PassData>(EMPTY);
  const [notice, setNotice] = useState("");
  const [redeeming, setRedeeming] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [partnerRewards, setPartnerRewards] = useState<Reward[]>([]);
  useEffect(() => {
    let active = true;
    void loadPartnerRewards().then((list) => { if (active) setPartnerRewards(list); }).catch(() => undefined);
    return () => { active = false; };
  }, [refreshKey]);
  useEffect(() => {
    let active = true;
    if (!user) { setData(EMPTY); return () => { active = false; }; }
    void loadPassData(user.id, config).then((next) => { if (active) setData(next); })
      .catch((err: unknown) => { if (active) setNotice(err instanceof Error ? err.message : "Could not load your pass."); });
    return () => { active = false; };
  }, [user, config, refreshKey]);

  const { checkIns, transactions, total } = data;
  const rewards = useMemo(() => [...config.rewards, ...partnerRewards].sort((a, b) => a.points - b.points), [config.rewards, partnerRewards]);
  const nextReward = rewards.find((reward) => reward.points > total);
  const discoveries = useMemo(() => config.producers.filter((producer) => producer.published), [config.producers]);
  const completedByProducer = useMemo(() => {
    const records = new Map<string, (typeof checkIns)[number]>();
    checkIns.forEach((checkIn) => { if (!records.has(checkIn.producerId)) records.set(checkIn.producerId, checkIn); });
    return records;
  }, [checkIns]);
  const currentIndex = discoveries.findIndex((producer) => !completedByProducer.has(producer.id));
  const rewardProgress = nextReward ? Math.min(100, Math.round((total / nextReward.points) * 100)) : 100;

  async function redeem(rewardId: string) {
    if (!user) return;
    setRedeeming(rewardId);
    setNotice("");
    try {
      const result = await redeemSecureReward(rewardId);
      setNotice(`Redemption recorded for ${result.points} points. Real-world fulfilment is not configured.`);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not redeem this reward.");
    } finally {
      setRedeeming("");
    }
  }

  return (
    <Page title="My Pass">
      <section className="pass-page">
        <div className="pass-page__inner">
          <header className="pass-header">
            <Badge><Ticket className="h-3 w-3" /> {copy["badge"]}</Badge>
            <p className="pass-header__edition">PERSONAL EXPLORATION PASSPORT</p>
            <h1>{copy["title"]}</h1>
            <p>{copy["text"]}</p>
          </header>

          <section className="pass-overview" aria-labelledby="pass-overview-title">
            <div className="pass-overview__top"><div><p className="pass-kicker">LIWA PASS / CURRENT EDITION</p><h2 id="pass-overview-title">Your journey, collected.</h2></div><span className="pass-overview__seal"><Compass /></span></div>
            <div className="pass-overview__balance"><span>Liwa Points</span><strong>{total}</strong><small>{nextReward ? `${nextReward.points - total} points to ${nextReward.title}` : "Every reward milestone reached"}</small></div>
            <div className="pass-overview__meter" role="progressbar" aria-valuenow={rewardProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Progress towards next reward"><span style={{ width: `${rewardProgress}%` }} /></div>
            <div className="pass-overview__stats"><span><b>{checkIns.length}</b> check-ins</span><span><b>{discoveries.filter((producer) => completedByProducer.has(producer.id)).length}</b> discoveries</span><span><b>{nextReward ? nextReward.points : "—"}</b> next milestone</span></div>
            <p className="pass-overview__note">{user ? "Balance and activity are calculated from your Supabase account transactions." : "Sign in from Profile to view account activity. No points are added automatically."}</p>
          </section>

          {!user ? <div className="card-surface mt-5 p-5"><p className="text-sm text-muted-foreground">Sign in to see your account points, check-ins and reward history.</p><Button className="mt-3" to="/profile" variant="outline">Sign in or create an account</Button></div> : null}
          {notice ? <p className="mt-4 text-sm text-muted-foreground" role="status">{notice}</p> : null}

          <section className="pass-actions" aria-label="Pass actions">
            <Button to="/scan" size="lg"><ScanLine /> Scan a location <ArrowUpRight /></Button>
            <Button to="/map" size="lg" variant="outline"><MapPinned /> Explore Al Dhafra <ArrowUpRight /></Button>
          </section>

          <section className="pass-roadmap" aria-labelledby="roadmap-title">
            <div className="pass-section-heading"><div><p className="pass-kicker">THE EXPEDITION LOG</p><h2 id="roadmap-title">Available discoveries.</h2></div><span className="pass-section-heading__count">{discoveries.length} destinations</span></div>
            <p className="pass-roadmap__intro">Your directory milestones are shown as available discoveries, not a prescribed geographical route. Check in to turn a future stop into part of your personal record.</p>
            {discoveries.length ? (
              <div className="pass-roadmap__list">
                {discoveries.map((producer, index) => {
                  const record = completedByProducer.get(producer.id);
                  const status = record ? "complete" : index === currentIndex ? "current" : "upcoming";
                  const hostedExperience = producer.experiences[0];
                  return <article key={producer.id} className={`pass-milestone pass-milestone--${status}`}>
                    <div className="pass-milestone__marker" aria-label={status === "complete" ? "Completed" : status === "current" ? "Current discovery" : "Upcoming discovery"}>{record ? <Check /> : <span>{String(index + 1).padStart(2, "0")}</span>}</div>
                    <div className="pass-milestone__body">
                      <div className="pass-milestone__meta"><span>{status === "complete" ? "COLLECTED" : status === "current" ? "NEXT DISCOVERY" : "AVAILABLE"}</span><span>{producer.location}</span></div>
                      <h3>{producer.name}</h3><p>{hostedExperience?.title || producer.description}</p>
                      {record ? <div className="pass-milestone__record"><span>{formatDate(record.checkedInAt)}</span><b>+{record.points} points</b></div> : <Button to={`/producers/${producer.slug}`} variant="ghost" size="sm">View destination <ChevronRight className="rtl:rotate-180" /></Button>}
                    </div>
                  </article>;
                })}
              </div>
            ) : <div className="card-surface pass-empty">No destinations are available yet.</div>}
          </section>

          {rewards.length ? (
            <section className="pass-rewards" aria-labelledby="rewards-title">
              <div className="pass-section-heading"><div><p className="pass-kicker">COLLECTIBLE MILESTONES</p><h2 id="rewards-title">Rewards along the way.</h2></div><Gift className="pass-section-heading__icon" /></div>
              <p className="pass-roadmap__intro">Reward requests are recorded as pending. Real-world fulfilment is not configured.</p>
              <ul className="pass-reward-list">
                {rewards.map((reward) => {
                  const unlocked = total >= reward.points;
                  const pct = Math.min(100, Math.round((total / reward.points) * 100));
                  return <li key={reward.id} className={`pass-reward pass-reward--${unlocked ? "unlocked" : "locked"}`}>
                    <div className="pass-reward__top"><div><p>{reward.title}</p><span>{reward.description}</span></div><span className="badge badge--outline">{unlocked ? <><Check className="h-3 w-3" /> Eligible</> : <><Lock className="h-3 w-3" /> {reward.points} pts</>}</span></div>
                    <div className="pass-reward__bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${reward.title} progress`}><span style={{ width: `${pct}%` }} /></div>
                    <small>{unlocked ? "Points threshold reached" : `${Math.max(0, reward.points - total)} points remaining`}</small>
                    {unlocked ? user
                      ? <Button className="mt-3" size="sm" onClick={() => { void redeem(reward.id); }} disabled={!!redeeming}>{redeeming === reward.id ? "Recording…" : "Redeem points"}</Button>
                      : <Button className="mt-3" size="sm" variant="outline" to="/profile">Sign in to redeem</Button>
                      : null}
                  </li>;
                })}
              </ul>
            </section>
          ) : null}

          <section className="pass-log" aria-labelledby="log-title">
            <div className="pass-section-heading"><div><p className="pass-kicker">PERSONAL RECORD</p><h2 id="log-title">Points history.</h2></div><Button to="/check-ins" variant="ghost" size="sm">All history <ChevronRight className="rtl:rotate-180" /></Button></div>
            {transactions.length ? <ol className="pass-log__list">{transactions.slice(0, 12).map((item) => <li key={item.id}><span className="pass-log__stamp">{item.reason === "reward_redemption" ? <Gift /> : <QrCode />}</span><div><strong>{item.description}</strong><small>{formatDate(item.createdAt)}</small></div><b>{item.points > 0 ? "+" : ""}{item.points}</b></li>)}</ol> : <div className="card-surface pass-empty"><History className="h-6 w-6 text-accent" /><p>{user ? "No point transactions yet." : "Sign in to view account points history."}</p>{!user ? <Button to="/profile">Open Profile</Button> : <Button to="/scan">Open scanner</Button>}</div>}
          </section>
        </div>
      </section>
    </Page>
  );
}
