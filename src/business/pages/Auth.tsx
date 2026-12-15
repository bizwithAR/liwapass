import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/client";

const INVITE_KEY = "liwa_invite";
type SessionState = Session | null | undefined;
type OwnerState = "checking" | "owner" | "visitor" | "error";

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="center auth"><div className="glass card">{children}</div></div>;
}

export function Entry({ session }: { session: SessionState }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"invite" | "signin">("invite");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ownerState, setOwnerState] = useState<OwnerState>(session ? "checking" : "visitor");

  useEffect(() => {
    let active = true;
    if (!session) {
      setOwnerState("visitor");
      return () => { active = false; };
    }
    setOwnerState("checking");
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from("businesses").select("id").eq("owner_id", session.user.id).maybeSingle();
        if (!active) return;
        if (queryError) { setError(queryError.message); setOwnerState("error"); return; }
        setOwnerState(data ? "owner" : "visitor");
      } catch (e) {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Could not verify business access.");
        setOwnerState("error");
      }
    })();
    return () => { active = false; };
  }, [session?.user.id]);

  if (session === undefined || ownerState === "checking") return <div className="bp-center" aria-busy="true">Loading…</div>;
  if (ownerState === "owner") return <Navigate to="/business/dashboard" replace />;

  async function verifyInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const normalized = code.trim().toUpperCase();
    try {
      const { data, error: verifyError } = await supabase.rpc("verify_invitation", { p_code: normalized });
      if (verifyError || !data) throw new Error("This invitation code is invalid, expired or already used.");
      if (session) {
        sessionStorage.setItem(INVITE_KEY, normalized);
        navigate("/business/onboarding");
      } else {
        sessionStorage.setItem(INVITE_KEY, normalized);
        navigate("/business/register");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not verify this invitation."); }
    finally { setBusy(false); }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw new Error("Email or password is incorrect.");
      const pendingCode = sessionStorage.getItem(INVITE_KEY);
      if (pendingCode) navigate("/business/onboarding");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign in."); }
    finally { setBusy(false); }
  }

  if (ownerState === "error") return <Shell><h2>Could not check partner access</h2><p className="err" role="alert">{error}</p><button className="pbtn" onClick={() => { setError(""); setOwnerState("checking"); if (session) void supabase.from("businesses").select("id").eq("owner_id", session.user.id).maybeSingle().then(({ data, error: queryError }) => { if (queryError) { setError(queryError.message); setOwnerState("error"); } else setOwnerState(data ? "owner" : "visitor"); }); }}>Try again</button></Shell>;

  return <Shell>
    <div className="brand dark">Liwa Pass<small>Partner</small></div>
    <h2>Your business belongs in Liwa.</h2>
    <p className="muted">Join the Liwa Pass partner programme: list your business, welcome visitors with a check-in QR and offer rewards they can redeem.</p>
    {session ? <p className="muted sm">Signed in as {session.user.email}. Your visitor account can be used for partner onboarding; no second account is needed.</p> : null}
    {mode === "invite" ? <form onSubmit={(event) => void verifyInvitation(event)}>
      <label className="fld">Invitation code<input value={code} onChange={(event) => setCode(event.target.value)} placeholder="LIWA-XXXX-XXXX" required autoComplete="off" /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="pbtn" disabled={busy}>{busy ? "Checking…" : session ? "Verify and continue" : "Verify invitation"}</button>
      <p className="muted sm">{!session ? <>Already a partner? <a href="#signin" onClick={(event) => { event.preventDefault(); setError(""); setMode("signin"); }}>Sign in</a><br /></> : null}No invitation? Contact the Liwa Pass team to request one.</p>
    </form> : <form onSubmit={(event) => void signIn(event)}>
      <label className="fld">Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
      <label className="fld">Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="pbtn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="muted sm"><a href="#invite" onClick={(event) => { event.preventDefault(); setError(""); setMode("invite"); }}>Use an invitation code instead</a></p>
    </form>}
  </Shell>;
}

export function Register({ session }: { session: SessionState }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const code = sessionStorage.getItem(INVITE_KEY);

  async function continueExistingAccount() {
    if (!code) { navigate("/business/login", { replace: true }); return; }
    navigate("/business/onboarding");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!code) { navigate("/business/login", { replace: true }); return; }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) { setError("Enter a valid email address."); return; }
    if (form.password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (form.password !== form.confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: { data: { full_name: form.name.trim(), display_name: form.name.trim().slice(0, 40) } },
      });
      if (signUpError) throw signUpError;
      if (!data.session) {
        setError("Account created. Confirm your email, then sign in here to finish setup. The invitation will be consumed only when your business is created.");
        return;
      }
      navigate("/business/onboarding");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create your account."); }
    finally { setBusy(false); }
  }

  if (session) return <Shell><h2>Continue partner setup</h2><p className="muted">This signed-in account will be used for the partner portal.</p>{error && <p className="err" role="alert">{error}</p>}<button className="pbtn" disabled={busy || !code} onClick={() => void continueExistingAccount()}>{busy ? "Continuing…" : "Continue with this account"}</button></Shell>;
  if (!code) return <Navigate to="/business/login" replace />;

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  return <Shell><h2>Create your owner account</h2><p className="muted">Your invitation is valid. Set up your login.</p>
    <form onSubmit={(event) => void submit(event)}>
      <label className="fld">Full name<input value={form.name} onChange={set("name")} required autoComplete="name" /></label>
      <label className="fld">Email<input type="email" value={form.email} onChange={set("email")} required autoComplete="email" /></label>
      <label className="fld">Password<input type="password" value={form.password} onChange={set("password")} required minLength={8} autoComplete="new-password" /></label>
      <label className="fld">Confirm password<input type="password" value={form.confirmPassword} onChange={set("confirmPassword")} required minLength={8} autoComplete="new-password" /></label>
      {error && <p className="err" role="alert">{error}</p>}<button className="pbtn" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
    </form></Shell>;
}
