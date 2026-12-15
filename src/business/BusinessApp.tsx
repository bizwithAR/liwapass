import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { cloudEnabled, getSupabase } from "@/lib/supabase";
import { setBusinessClient } from "./lib/client";
import Layout from "./components/BusinessLayout";
import { Entry, Register } from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import { Checkins, Rewards, Redemptions, Profile } from "./pages/Manage";
import "./business.css";

/** `undefined` = still loading, `null` = signed out. */
type SessionState = Session | null | undefined;

function Guard({ s, children }: { s: SessionState; children: React.ReactNode }) {
  if (s === undefined) return <div className="center">Loading…</div>;
  return s ? <>{children}</> : <Navigate to="/business/login" replace />;
}

export default function BusinessApp() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState("");
  const [session, setSession] = useState<SessionState>(undefined);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!cloudEnabled) return;
    let active = true;
    let off = () => {};
    getSupabase()
      .then(async (sb) => {
        setBusinessClient(sb);
        const { data } = await sb.auth.getSession();
        if (!active) return;
        setSession(data.session);
        setReady(true);
        const { data: listener } = sb.auth.onAuthStateChange((_e, s) => { if (active) setSession(s); });
        off = () => listener.subscription.unsubscribe();
      })
      .catch((e: unknown) => { if (active) setFailed(e instanceof Error ? e.message : "Could not connect."); });
    return () => { active = false; off(); };
  }, []);

  useEffect(() => { document.title = "Liwa Pass · Partner portal"; }, [pathname]);

  if (!cloudEnabled) {
    return <div className="biz"><div className="center"><div className="glass card"><h2>Partner portal unavailable</h2><p className="muted">Supabase is not configured for this build. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see vercel.env) and redeploy.</p></div></div></div>;
  }
  if (failed) return <div className="biz"><div className="center"><div className="glass card"><h2>Could not connect</h2><p className="err">{failed}</p></div></div></div>;
  if (!ready) return <div className="biz"><div className="center">Loading…</div></div>;

  return (
    <div className="biz">
      <Routes>
        <Route path="login" element={<Entry session={session} />} />
        <Route path="register" element={<Register session={session} />} />
        <Route path="onboarding" element={<Guard s={session}><Onboarding session={session as Session} /></Guard>} />
        <Route element={<Guard s={session}><Layout session={session as Session} /></Guard>}>
          <Route index element={<Navigate to="/business/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="checkins" element={<Checkins />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="redemptions" element={<Redemptions />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/business/login" replace />} />
      </Routes>
    </div>
  );
}
