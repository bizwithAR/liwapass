import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { LogIn, Sun, Coins, PackageCheck, QrCode, Gift, Receipt, Store, Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/client";
import { Metric, Empty, Pill, fmt } from "../components/ui";
import type { BusinessCheckin, BusinessOutletContext, BusinessRedemption } from "../types";

export default function Dashboard() {
  const { biz, reload } = useOutletContext<BusinessOutletContext>();
  const [checkins, setCheckins] = useState<BusinessCheckin[]>([]);
  const [redemptions, setRedemptions] = useState<BusinessRedemption[]>([]);
  const [range, setRange] = useState(7);
  const [error, setError] = useState("");
  const [listingBusy, setListingBusy] = useState(false);
  const [listingError, setListingError] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([
      supabase.from("business_checkins").select("*").eq("business_id", biz.id).order("created_at", { ascending: false }).limit(200),
      supabase.from("business_redemptions").select("*").eq("business_id", biz.id).order("redeemed_at", { ascending: false }).limit(200),
    ]).then(([checkinResult, redemptionResult]) => {
      if (!active) return;
      const queryError = checkinResult.error ?? redemptionResult.error;
      if (queryError) { setError(queryError.message); return; }
      setCheckins((checkinResult.data ?? []) as BusinessCheckin[]);
      setRedemptions((redemptionResult.data ?? []) as BusinessRedemption[]);
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Could not load activity."); });
    return () => { active = false; };
  }, [biz.id]);

  const successful = checkins.filter((row) => row.status === "successful");
  const dayKey = (date: string | Date) => new Date(date).toDateString();
  const today = successful.filter((row) => dayKey(row.created_at) === dayKey(new Date())).length;
  const days = Array.from({ length: range }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (range - 1 - index));
    return { date, count: successful.filter((row) => dayKey(row.created_at) === dayKey(date)).length };
  });
  const max = Math.max(1, ...days.map((item) => item.count));
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const feed = [
    ...checkins.slice(0, 6).map((row) => ({ title: "Check-in", at: row.created_at, ref: `#${row.id.slice(0, 8)}`, status: row.status })),
    ...redemptions.slice(0, 6).map((row) => ({ title: `Redemption: ${row.reward_name || "Reward"}`, at: row.redeemed_at, ref: `#${row.id.slice(0, 8)}`, status: row.status })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 8);
  const isListed = biz.is_listed !== false;

  async function toggleListing() {
    setListingError("");
    setListingBusy(true);
    try {
      const { error: updateError } = await supabase.rpc("set_business_listing", { p_is_listed: !isListed });
      if (updateError) { setListingError(updateError.message); return; }
      await reload();
    } catch (e) {
      setListingError(e instanceof Error ? e.message : "Could not update listing visibility.");
    } finally {
      setListingBusy(false);
    }
  }

  return <>
    <div className="hello"><h2>{greeting}, {biz.name}.</h2><p className="muted">Here's how your business is performing on Liwa Pass.</p></div>
    {error ? <p role="alert" className="err">{error}</p> : null}
    <section className="solid panel">
      <div className="row between"><div><h3>Public business card</h3><p className="muted">{isListed ? "Your card is visible to visitors. Unlisting hides it from browsing; check-ins and rewards stay active." : "Your card is hidden from public browsing. Your partner dashboard remains active."}</p></div><Pill s={isListed ? "active" : "paused"} /></div>
      {listingError ? <p role="alert" className="err">{listingError}</p> : null}
      <button type="button" className={`pbtn ${isListed ? "ghost" : ""}`} onClick={() => void toggleListing()} disabled={listingBusy}>
        {isListed ? <EyeOff size={16} /> : <Eye size={16} />}{listingBusy ? "Updating…" : isListed ? "Unlist business" : "Make listing public"}
      </button>
    </section>
    <div className="grid4">
      <Metric icon={LogIn} label="Total check-ins" value={successful.length} /><Metric icon={Sun} label="Today's check-ins" value={today} />
      <Metric icon={Coins} label="Points awarded" value={successful.reduce((sum, row) => sum + (row.points_awarded ?? 0), 0)} /><Metric icon={PackageCheck} label="Rewards redeemed" value={redemptions.filter((row) => row.status === "completed").length} />
    </div>
    <section className="solid panel"><div className="row between"><h3>Visitor activity</h3>
      <div className="seg">{[7, 30].map((count) => <button key={count} className={range === count ? "on" : ""} onClick={() => setRange(count)}>{count} days</button>)}</div></div>
      <div className="chart" data-lenis-prevent>{days.map(({ date, count }) => <div key={date.getTime()} className="bar" title={`${date.toLocaleDateString([], { month: "short", day: "numeric" })}: ${count} check-ins`}><i style={{ height: `${(count / max) * 100}%` }} /><span>{range === 7 || date.getDate() % 5 === 0 ? date.getDate() : ""}</span></div>)}</div></section>
    <div className="cols">
      <section className="solid panel"><h3>Recent activity</h3>{feed.length ? feed.map((item, index) => <div className="feed" key={`${item.ref}-${index}`}><div><b>{item.title}</b><small>{fmt(item.at)} · {item.ref}</small></div><Pill s={item.status} /></div>) : <Empty>No activity yet. Display your check-in QR to welcome your first visitor.</Empty>}</section>
      <section className="solid panel"><h3>Quick actions</h3><div className="qa">
        <Link to="/business/checkins"><QrCode size={18} />View check-in QR</Link><Link to="/business/rewards"><Gift size={18} />Manage rewards</Link><Link to="/business/redemptions"><Receipt size={18} />View redemptions</Link><Link to="/business/profile"><Store size={18} />Edit business profile</Link>
      </div></section>
    </div>
  </>;
}
