import { useState, type FormEvent } from "react";
import { LogIn, LogOut, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useVisitorAuth } from "@/lib/visitorAuth";

export default function VisitorAccountPanel() {
  const { enabled, schemaReady, schemaError, checking, user, profileError, signIn, signUp, signOut } = useVisitorAuth();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "sign-up") {
        setMessage(await signUp(email, password, displayName));
      } else {
        setMessage((await signIn(email, password)) ?? "Signed in.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    setBusy(true);
    setMessage("");
    try {
      await signOut();
      setMessage("Signed out.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="profile-account card-surface p-5 sm:p-6" aria-labelledby="account-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="profile-kicker">VISITOR ACCOUNT</p>
          <h2 id="account-title" className="mt-1 text-xl font-semibold text-primary">Your Liwa Pass account</h2>
        </div>
        {user ? <LogIn className="h-5 w-5 text-accent" /> : <UserPlus className="h-5 w-5 text-accent" />}
      </div>
      {!enabled ? <p className="mt-4 text-sm text-muted-foreground">Supabase is not configured for this build. Account sign-in is unavailable.</p> : null}
      {enabled && checking ? <p className="mt-4 text-sm text-muted-foreground" role="status">Restoring your session…</p> : null}
      {enabled && !checking && !schemaReady && !user ? <p className="mt-4 text-sm text-accent2" role="alert">{schemaError || "Apply the current project's Supabase schema before creating an account."}</p> : null}
      {enabled && !checking && user ? (
        <div className="mt-4">
          <p className="text-sm text-muted-foreground">Signed in as <strong className="text-primary">{user.email}</strong></p>
          {profileError ? <p className="mt-3 text-sm text-accent2" role="alert">{profileError}</p> : null}
          <Button className="mt-4" variant="outline" onClick={leave} disabled={busy}><LogOut /> Sign out</Button>
        </div>
      ) : null}
      {enabled && schemaReady && !checking && !user ? (
        <>
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant={mode === "sign-in" ? "secondary" : "ghost"} onClick={() => { setMode("sign-in"); setMessage(""); }}>Sign in</Button>
            <Button size="sm" variant={mode === "sign-up" ? "secondary" : "ghost"} onClick={() => { setMode("sign-up"); setMessage(""); }}>Create account</Button>
          </div>
          <form className="mt-4 grid gap-3" onSubmit={submit}>
            {mode === "sign-up" ? <label className="grid gap-1.5 text-sm font-medium text-primary">Display name<input className="field" value={displayName} maxLength={40} autoComplete="name" required onChange={(event) => setDisplayName(event.target.value)} /></label> : null}
            <label className="grid gap-1.5 text-sm font-medium text-primary">Email<input className="field" type="email" value={email} autoComplete="email" required onChange={(event) => setEmail(event.target.value)} /></label>
            <label className="grid gap-1.5 text-sm font-medium text-primary">Password<input className="field" type="password" value={password} minLength={8} autoComplete={mode === "sign-up" ? "new-password" : "current-password"} required onChange={(event) => setPassword(event.target.value)} /></label>
            <Button className="mt-1 justify-self-start" type="submit" disabled={busy}>{mode === "sign-up" ? "Create account" : "Sign in"}</Button>
          </form>
        </>
      ) : null}
      {message ? <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p> : null}
    </section>
  );
}
