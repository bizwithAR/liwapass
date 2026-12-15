import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, Navigate, useLocation } from "react-router-dom";
import { LayoutDashboard, QrCode, Gift, Receipt, Store, LogOut, Menu, X } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/client";
import type { Business } from "../types";

const nav = [
  ["dashboard", "Overview", LayoutDashboard],
  ["checkins", "Check-ins", QrCode],
  ["rewards", "Rewards", Gift],
  ["redemptions", "Redemptions", Receipt],
  ["profile", "Business profile", Store],
] as const;

type Props = { session: Session };

export default function BusinessLayout({ session }: Props) {
  const [biz, setBiz] = useState<Business | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  const load = useCallback(async () => {
    setError("");
    const { data, error: queryError } = await supabase
      .from("businesses")
      .select("*,business_locations(*),business_checkin_codes(*)")
      .eq("owner_id", session.user.id)
      .maybeSingle();
    if (queryError) {
      setError(queryError.message);
      setBiz(null);
      return;
    }
    setBiz((data as Business | null) ?? null);
  }, [session.user.id]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => setOpen(false), [loc.pathname]);

  if (biz === undefined) return <div className="center" aria-busy="true">Loading…</div>;
  if (error) return <div className="center"><div className="glass card"><h2>Could not load business</h2><p className="err">{error}</p><button className="pbtn" onClick={() => void load()}>Try again</button></div></div>;
  if (!biz) return <Navigate to="/business/onboarding" replace />;

  const title = nav.find(([path]) => loc.pathname.endsWith(path))?.[1] ?? "Overview";
  const initial = biz.name.trim().charAt(0).toUpperCase() || "L";
  const avatar = biz.logo_url ? <img src={biz.logo_url} alt="" /> : initial;

  return <div className="app">
    <aside className={`side ${open ? "open" : ""}`} data-lenis-prevent>
      <div className="brand">Liwa Pass<small>Partner</small></div>
      <nav>{nav.map(([path, label, Icon]) => <NavLink key={path} to={`/business/${path}`}><Icon size={18} />{label}</NavLink>)}</nav>
      <div className="acct"><div className="av">{avatar}</div><div><b>{biz.name}</b><small>{session.user.email}</small></div>
        <button className="icon" title="Sign out" aria-label="Sign out" onClick={() => { void supabase.auth.signOut(); }}><LogOut size={18} /></button>
      </div>
    </aside>
    {open && <div className="scrim" onClick={() => setOpen(false)} />}
    <div className="main">
      <header className="top glass">
        <button className="icon menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        <h1>{title}</h1><span className="grow" /><span className="bn">{biz.name}</span><div className="av">{avatar}</div>
      </header>
      <main className="page"><Outlet context={{ biz, reload: load }} /></main>
    </div>
  </div>;
}
