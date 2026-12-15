import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { toCanvas } from "qrcode";
import { Download, Printer, Plus } from "lucide-react";
import { supabase } from "../lib/client";
import { Empty, Pill, fmt, vis } from "../components/ui";
import type { BusinessOutletContext, BusinessRedemption } from "../types";

type CheckinRow = { id: string; visitor_id: string; points_awarded: number; status: string; created_at: string };
type Reward = { id: string; name: string; description: string | null; points_required: number; quantity_available: number; quantity_redeemed: number; status: "active" | "paused"; valid_until: string | null };
type RewardForm = { name: string; description: string; points: string; qty: string; until: string };
type ProfileForm = { name: string; short_description: string; description: string; phone: string; email: string; website: string };

const initialReward: RewardForm = { name: "", description: "", points: "", qty: "", until: "" };

function QrCanvas({ value }: { value: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvasRef.current || !value) return;
    void toCanvas(canvasRef.current, value, { width: 220, errorCorrectionLevel: "M", margin: 2 }).catch(() => undefined);
  }, [value]);
  return <canvas ref={canvasRef} aria-label="Business check-in QR code" />;
}

export function Checkins() {
  const { biz } = useOutletContext<BusinessOutletContext>();
  const [checkins, setCheckins] = useState<CheckinRow[] | undefined>();
  const [days, setDays] = useState(7);
  const [error, setError] = useState("");
  const location = biz.business_locations[0];
  const token = biz.business_checkin_codes.find((code) => code.is_active)?.secure_token;
  const url = token ? `${window.location.origin}/scan?code=${encodeURIComponent(token)}` : "";

  useEffect(() => {
    let active = true;
    void supabase.from("business_checkins").select("*").eq("business_id", biz.id)
      .order("created_at", { ascending: false }).limit(500)
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) { setError(queryError.message); setCheckins([]); return; }
        setCheckins((data ?? []) as CheckinRow[]);
      });
    return () => { active = false; };
  }, [biz.id]);

  const shown = (checkins ?? []).filter((row) => Date.now() - Date.parse(row.created_at) < days * 86_400_000);
  const download = () => {
    const canvas = document.querySelector<HTMLCanvasElement>("#business-checkin-qr canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${biz.name}-liwa-qr.png`;
    link.click();
  };

  return <>
    <section className="solid panel qr"><div id="print-area"><div id="business-checkin-qr">{url ? <QrCanvas value={url} /> : <p className="muted">No active QR code</p>}</div><h3>{biz.name}</h3><p className="muted">{[location?.address, location?.area].filter(Boolean).join(", ")}</p></div>
      <div><span className={`pill ${token ? "active" : "paused"}`}>{token ? "Check-in active" : "Check-in off"}</span>
        <h3>Display this QR at your entrance or counter</h3><p className="muted">Visitors scan it in their Liwa Pass passport to collect points. The code holds only a secure identifier, and points are awarded on the server.</p>
        <div className="row"><button className="pbtn" onClick={download} disabled={!token}><Download size={16} />Download QR</button><button className="pbtn ghost" onClick={() => window.print()} disabled={!token}><Printer size={16} />Print poster</button></div></div></section>
    <section className="solid panel"><div className="row between"><h3>Check-in history</h3><div className="seg">{[1, 7, 30].map((count) => <button key={count} className={days === count ? "on" : ""} onClick={() => setDays(count)}>{count === 1 ? "Today" : `${count} days`}</button>)}</div></div>
      {error ? <p role="alert" className="err">{error}</p> : null}
      {checkins === undefined ? <p className="muted">Loading…</p> : !shown.length ? <Empty>No check-ins in this period.</Empty> :
        <div className="tw" data-lenis-prevent><table><thead><tr><th>Reference</th><th>Visitor</th><th>Location</th><th>Date</th><th>Points</th><th>Status</th></tr></thead>
          <tbody>{shown.map((row) => <tr key={row.id}><td>#{row.id.slice(0, 8)}</td><td>{vis(row.visitor_id)}</td><td>{location?.name ?? biz.name}</td><td>{fmt(row.created_at)}</td><td>{row.points_awarded}</td><td><Pill s={row.status} /></td></tr>)}</tbody></table></div>}</section>
  </>;
}

export function Rewards() {
  const { biz } = useOutletContext<BusinessOutletContext>();
  const [list, setList] = useState<Reward[] | undefined>();
  const [show, setShow] = useState(false);
  const [form, setForm] = useState<RewardForm>(initialReward);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error: queryError } = await supabase.from("business_rewards").select("*")
      .eq("business_id", biz.id).order("created_at", { ascending: false }).limit(200);
    if (queryError) { setError(queryError.message); setList([]); return; }
    setList((data ?? []) as Reward[]);
  }
  useEffect(() => { void load(); }, [biz.id]);
  const set = (key: keyof RewardForm) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const status = (reward: Reward) => reward.status === "paused" ? "paused" : reward.valid_until && new Date(reward.valid_until) < new Date() ? "expired" : reward.quantity_available - reward.quantity_redeemed <= 0 ? "out_of_stock" : "active";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const { error: insertError } = await supabase.from("business_rewards").insert({ business_id: biz.id, name: form.name.trim(), description: form.description.trim(), points_required: Number(form.points), quantity_available: Number(form.qty), status: "active", valid_until: form.until || null });
    setBusy(false);
    if (insertError) { setError(insertError.message); return; }
    setShow(false); setForm(initialReward); await load();
  }

  async function toggle(reward: Reward) {
    setError("");
    const { error: updateError } = await supabase.from("business_rewards").update({ status: reward.status === "paused" ? "active" : "paused", updated_at: new Date().toISOString() }).eq("id", reward.id).eq("business_id", biz.id);
    if (updateError) { setError(updateError.message); return; }
    await load();
  }

  return <>
    <div className="row between"><p className="muted">Active rewards appear in the visitor rewards list.</p><button className="pbtn" onClick={() => setShow((value) => !value)}><Plus size={16} />Create reward</button></div>
    {error ? <p role="alert" className="err">{error}</p> : null}
    {show && <form className="solid panel" onSubmit={(event) => void save(event)}>
      <label className="fld">Reward name<input value={form.name} onChange={set("name")} required maxLength={120} /></label>
      <label className="fld">Description<textarea rows={3} value={form.description} onChange={set("description")} maxLength={2000} /></label>
      <div className="row"><label className="fld">Points required<input type="number" min="1" step="1" value={form.points} onChange={set("points")} required /></label><label className="fld">Quantity available<input type="number" min="1" step="1" value={form.qty} onChange={set("qty")} required /></label><label className="fld">Valid until (optional)<input type="date" value={form.until} onChange={set("until")} /></label></div>
      <button className="pbtn" disabled={busy}>{busy ? "Saving…" : "Save reward"}</button></form>}
    {list === undefined ? <p className="muted">Loading…</p> : !list.length ? <Empty>No rewards yet. Create your first reward so visitors have a reason to come back.</Empty> :
      <div className="grid3">{list.map((reward) => <div className="solid panel reward" key={reward.id}><div className="row between"><h3>{reward.name}</h3><Pill s={status(reward)} /></div><p className="muted">{reward.description}</p>
        <p><b>{reward.points_required}</b> points · {reward.quantity_redeemed} of {reward.quantity_available} redeemed</p>
        <button className="pbtn ghost" onClick={() => void toggle(reward)}>{reward.status === "paused" ? "Activate" : "Pause"}</button></div>)}</div>}
  </>;
}

export function Redemptions() {
  const { biz } = useOutletContext<BusinessOutletContext>();
  const [list, setList] = useState<BusinessRedemption[] | undefined>();
  const [error, setError] = useState("");
  async function load() {
    const { data, error: queryError } = await supabase.from("business_redemptions").select("*")
      .eq("business_id", biz.id).order("redeemed_at", { ascending: false }).limit(500);
    if (queryError) { setError(queryError.message); setList([]); return; }
    setList((data ?? []) as BusinessRedemption[]);
  }
  useEffect(() => { void load(); }, [biz.id]);
  async function confirm(id: string) {
    setError("");
    const { error: rpcError } = await supabase.rpc("confirm_redemption", { p_id: id });
    if (rpcError) { setError("This redemption can no longer be confirmed."); return; }
    await load();
  }
  const count = (status: string) => (list ?? []).filter((row) => row.status === status).length;

  return <>
    <div className="grid4">{[["Total", list?.length ?? 0], ["Pending", count("pending")], ["Completed", count("completed")], ["Expired", count("expired")]].map(([label, value]) => <div key={String(label)} className="glass metric"><b>{value}</b><span>{label}</span></div>)}</div>
    {error ? <p role="alert" className="err">{error}</p> : null}
    <section className="solid panel">{list === undefined ? <p className="muted">Loading…</p> : !list.length ? <Empty>No redemptions yet. They appear here when visitors redeem your rewards.</Empty> :
      <div className="tw" data-lenis-prevent><table><thead><tr><th>Reference</th><th>Reward</th><th>Visitor</th><th>Points</th><th>Date</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map((row) => <tr key={row.id}><td>#{row.id.slice(0, 8)}</td><td>{row.reward_name}</td><td>{vis(row.visitor_id)}</td><td>{row.points_spent}</td><td>{fmt(row.redeemed_at)}</td><td><Pill s={row.status} /></td>
          <td>{row.status === "pending" && <button className="pbtn sm" onClick={() => void confirm(row.id)}>Confirm</button>}</td></tr>)}</tbody></table></div>}</section>
  </>;
}

export function Profile() {
  const { biz, reload } = useOutletContext<BusinessOutletContext>();
  const [form, setForm] = useState<ProfileForm>({ name: biz.name, short_description: biz.short_description ?? "", description: biz.description ?? "", phone: biz.phone ?? "", email: biz.email ?? "", website: biz.website ?? "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof ProfileForm) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const { error: updateError } = await supabase.from("businesses").update({ ...form, name: form.name.trim(), website: form.website.trim() || null, updated_at: new Date().toISOString() }).eq("id", biz.id).eq("owner_id", biz.owner_id);
    setBusy(false);
    if (updateError) { setMessage(updateError.message); return; }
    setMessage("Profile saved."); await reload();
  }

  return <form className="solid panel" onSubmit={(event) => void save(event)}>
    {([["name", "Business name"], ["short_description", "Short description"], ["phone", "Phone"], ["email", "Email"], ["website", "Website"]] as const).map(([key, label]) => <label className="fld" key={key}>{label}<input value={form[key]} onChange={set(key)} required={key !== "website"} maxLength={key === "short_description" ? 160 : undefined} /></label>)}
    <label className="fld">Full description<textarea rows={4} value={form.description} onChange={set("description")} maxLength={5000} /></label>
    {message && <p role="status" className={message === "Profile saved." ? "ok" : "err"}>{message}</p>}<button className="pbtn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
  </form>;
}
