import { useCallback, useEffect, useState } from "react";
import { Copy, Loader2, Plus } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { getSupabase } from "@/lib/supabase";
import { Card, Notice, PageTitle } from "@/components/admin/fields";

type Invite = { id: string; is_active: boolean; expires_at: string | null; used_at: string | null; created_at: string };
type Business = { id: string; name: string; category: string | null; email: string | null; status: string; created_at: string };

const when = (d: string | null) => (d ? new Date(d).toLocaleDateString([], { dateStyle: "medium" }) : "—");

export default function Partners() {
  const { mode } = useConfigStore();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [days, setDays] = useState(30);
  const [fresh, setFresh] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const sb = await getSupabase();
      const [i, b] = await Promise.all([
        sb.from("business_invitations").select("id,is_active,expires_at,used_at,created_at").order("created_at", { ascending: false }).limit(50),
        sb.from("businesses").select("id,name,category,email,status,created_at").order("created_at", { ascending: false }).limit(200),
      ]);
      if (i.error) throw i.error;
      if (b.error) throw b.error;
      setInvites((i.data ?? []) as Invite[]);
      setBusinesses((b.data ?? []) as Business[]);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load partners. Run supabase/business-portal.sql first.");
    }
  }, []);
  useEffect(() => { if (mode === "cloud") void load(); }, [mode, load]);

  async function create() {
    setBusy(true); setFresh(""); setError("");
    try {
      const sb = await getSupabase();
      const { data, error: err } = await sb.rpc("admin_create_business_invitation", { p_days: days });
      if (err) throw err;
      setFresh(String(data));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create the invitation."); }
    setBusy(false);
  }
  async function rpc(fn: string, args: Record<string, unknown>) {
    try { const sb = await getSupabase(); const { error: err } = await sb.rpc(fn, args); if (err) throw err; await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "That did not work."); }
  }

  if (mode !== "cloud") return (<><PageTitle title="Partner businesses" /><Notice tone="warn">Partner businesses need Supabase. Connect it first (see vercel.env), then run supabase/business-portal.sql.</Notice></>);

  return (
    <>
      <PageTitle title="Partner businesses" description="Invite businesses to the partner portal at /business, and pause any that need to be taken off the site." />
      <div className="space-y-5">
        {error ? <Notice tone="warn">{error}</Notice> : null}
        <Card title="Create an invitation" description="Each code works once. Send it to the business; they enter it at /business/login.">
          <div className="flex flex-wrap items-end gap-3">
            <div><label className="mb-1.5 block text-sm font-semibold">Valid for (days)</label><input className="field w-28" type="number" min={1} max={365} value={days} onChange={(e) => setDays(Math.max(1, Math.min(365, Number(e.target.value) || 30)))} /></div>
            <button type="button" className="btn btn--primary" onClick={create} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Plus />} Create code</button>
          </div>
          {fresh ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[var(--radius-2)] bg-highlight px-4 py-3 text-highlight-foreground">
              <code className="text-lg font-bold tracking-wider">{fresh}</code>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => void navigator.clipboard?.writeText(fresh)}><Copy /> Copy</button>
              <span className="text-xs">Shown once. Copy it now.</span>
            </div>
          ) : null}
        </Card>

        <Card title={`Businesses (${businesses.length})`}>
          {businesses.length === 0 ? <p className="text-sm text-muted-foreground">No partner has registered yet.</p> : (
            <ul className="divide-y divide-border">
              {businesses.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0"><p className="truncate font-semibold text-primary">{b.name}</p><p className="text-xs text-muted-foreground">{[b.category, b.email, `joined ${when(b.created_at)}`].filter(Boolean).join(" · ")}</p></div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold ${b.status === "active" ? "text-success" : "text-accent2"}`}>{b.status}</span>
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => void rpc("admin_set_business_status", { p_id: b.id, p_status: b.status === "active" ? "suspended" : "active" })}>{b.status === "active" ? "Suspend" : "Reactivate"}</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Invitations">
          {invites.length === 0 ? <p className="text-sm text-muted-foreground">No invitations yet.</p> : (
            <ul className="divide-y divide-border">
              {invites.map((i) => {
                const state = i.used_at ? "used" : !i.is_active ? "revoked" : i.expires_at && new Date(i.expires_at) < new Date() ? "expired" : "open";
                return (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span>Created {when(i.created_at)} · expires {when(i.expires_at)}{i.used_at ? ` · used ${when(i.used_at)}` : ""}</span>
                    <span className="flex items-center gap-3"><b className={state === "open" ? "text-success" : "text-muted-foreground"}>{state}</b>
                      {state === "open" ? <button type="button" className="btn btn--outline btn--sm" onClick={() => void rpc("admin_revoke_business_invitation", { p_id: i.id })}>Revoke</button> : null}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
