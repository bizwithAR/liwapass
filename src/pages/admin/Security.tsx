import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { useConfigStore } from "@/config/store";
import { Card, Notice, PageTitle } from "@/components/admin/fields";

export default function Security() {
  const { changePassword } = useAuth();
  const { mode } = useConfigStore();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (next !== again) return setMsg({ ok: false, text: "The two new passwords don't match." });
    const err = await changePassword(cur, next);
    if (err) setMsg({ ok: false, text: err });
    else { setMsg({ ok: true, text: "Password changed." }); setCur(""); setNext(""); setAgain(""); }
  }

  return (
    <>
      <PageTitle title="Password" description={mode === "cloud" ? "Changes the password of your Supabase admin account." : undefined} />
      <div className="max-w-md space-y-5">
        {mode === "local" ? <Notice>This password only guards this browser's editor. Connect Supabase for real, server-checked admin accounts.</Notice> : null}
        <Card>
          <form onSubmit={submit} className="space-y-4">
            {([["Current password", cur, setCur], ["New password (8+ characters)", next, setNext], ["Repeat new password", again, setAgain]] as const).map(([label, v, set]) => (
              <div key={label}><label className="mb-1.5 block text-sm font-semibold">{label}</label><input className="field" type="password" value={v} onChange={(e) => set(e.target.value)} autoComplete={label.startsWith("Current") ? "current-password" : "new-password"} /></div>
            ))}
            {msg ? <p role="status" className={`text-sm font-semibold ${msg.ok ? "text-success" : "text-accent2"}`}>{msg.text}</p> : null}
            <button className="btn btn--primary" type="submit" disabled={!cur || !next}>Change password</button>
          </form>
        </Card>
      </div>
    </>
  );
}
