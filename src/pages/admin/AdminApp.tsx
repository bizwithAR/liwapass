import { lazy, Suspense, useState, type FormEvent } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  BarChart3, BriefcaseBusiness, Database, ExternalLink, FileText, Layers, LayoutTemplate, LogOut, Menu, Navigation, Palette,
  Save, Settings2, ShieldCheck, Sparkles, Store, Tags, Ticket, Undo2, UserPlus, X, Loader2, Lock,
} from "lucide-react";
import { useConfigStore } from "@/config/store";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const Dashboard = lazy(() => import("./Dashboard"));
const Branding = lazy(() => import("./Branding"));
const Appearance = lazy(() => import("./Appearance"));
const Effects = lazy(() => import("./Effects"));
const NavigationPage = lazy(() => import("./NavigationPage"));
const HomeEditor = lazy(() => import("./HomeEditor"));
const Producers = lazy(() => import("./Producers"));
const Categories = lazy(() => import("./Categories"));
const Highlights = lazy(() => import("./Highlights"));
const PagesText = lazy(() => import("./PagesText"));
const Points = lazy(() => import("./Points"));
const DataPage = lazy(() => import("./DataPage"));
const Security = lazy(() => import("./Security"));
const Partners = lazy(() => import("./Partners"));

const NAV = [
  { to: "/admin", label: "Dashboard", icon: BarChart3, end: true },
  { to: "/admin/branding", label: "Branding & SEO", icon: Sparkles },
  { to: "/admin/appearance", label: "Themes", icon: Palette },
  { to: "/admin/effects", label: "Effects", icon: Layers },
  { to: "/admin/navigation", label: "Navigation", icon: Navigation },
  { to: "/admin/home", label: "Home page", icon: LayoutTemplate },
  { to: "/admin/producers", label: "Producers", icon: Store },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/highlights", label: "Highlights & About", icon: BriefcaseBusiness },
  { to: "/admin/pages", label: "Page text", icon: FileText },
  { to: "/admin/points", label: "Points, rewards & QR", icon: Ticket },
  { to: "/admin/partners", label: "Partner businesses", icon: UserPlus },
  { to: "/admin/data", label: "Backup & publish", icon: Database },
  { to: "/admin/security", label: "Password", icon: ShieldCheck },
];

function Login() {
  const { login } = useAuth();
  const { mode } = useConfigStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const cloud = mode === "cloud";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const err = await login(email, password);
    if (err) setError(err);
    setBusy(false);
  }

  return (
    <div className="admin-scope flex min-h-screen items-center justify-center px-5 py-10">
      <form onSubmit={submit} className="card-surface w-full max-w-sm p-7">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground"><Lock className="h-5 w-5" /></div>
        <h1 className="mt-5 text-center text-2xl font-bold text-primary">Admin sign in</h1>
        <p className="mt-1.5 text-center text-sm text-muted-foreground">
          {cloud ? "Changes you publish go live for every visitor." : "Supabase isn't connected, so changes are saved in this browser only."}
        </p>
        {cloud ? (
          <>
            <label htmlFor="em" className="mb-1.5 mt-6 block text-sm font-semibold">Username</label>
            <input id="em" className="field" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </>
        ) : null}
        <label htmlFor="pw" className="mb-1.5 mt-4 block text-sm font-semibold">Password</label>
        <input id="pw" className="field" type="password" autoComplete="current-password" autoFocus={!cloud} value={password} onChange={(e) => setPassword(e.target.value)} />
        {error ? <p role="alert" className="mt-3 text-sm font-semibold text-accent2">{error}</p> : null}
        <button type="submit" className="btn btn--primary mt-5 w-full" disabled={busy || !password || (cloud && !email)}>
          {busy ? <Loader2 className="animate-spin" /> : null} Sign in
        </button>
        <Link to="/" className="mt-5 block text-center text-xs font-semibold text-muted-foreground hover:text-primary">Back to site</Link>
        {!cloud ? <p className="mt-6 rounded-[var(--radius-2)] bg-secondary px-3 py-2 text-center text-xs text-muted-foreground">First time? The starting password is <code className="font-bold">admin123</code>. You'll be asked to change it.</p> : null}
      </form>
    </div>
  );
}

function ForceChange() {
  const { changePassword, logout } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (next !== again) return setError("The two new passwords don't match.");
    setBusy(true);
    setError("");
    const err = await changePassword(current, next);
    if (err) setError(err);
    setBusy(false);
  }
  return (
    <div className="admin-scope flex min-h-screen items-center justify-center px-5 py-10">
      <form onSubmit={submit} className="card-surface w-full max-w-sm p-7">
        <h1 className="text-2xl font-bold text-primary">Choose a new password</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">You're still using the starting password. Set your own before editing the site.</p>
        {[["Current password", current, setCurrent, "current-password"], ["New password (8+ characters)", next, setNext, "new-password"], ["Repeat new password", again, setAgain, "new-password"]].map(([label, v, set, ac]) => (
          <div key={label as string} className="mt-4">
            <label className="mb-1.5 block text-sm font-semibold">{label as string}</label>
            <input className="field" type="password" autoComplete={ac as string} value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} />
          </div>
        ))}
        {error ? <p role="alert" className="mt-3 text-sm font-semibold text-accent2">{error}</p> : null}
        <button className="btn btn--primary mt-5 w-full" type="submit" disabled={busy || !current || !next}>Save password</button>
        <button type="button" onClick={logout} className="mt-4 w-full text-center text-xs font-semibold text-muted-foreground hover:text-primary">Sign out</button>
      </form>
    </div>
  );
}

function SaveBar() {
  const { dirty, save, discard, mode } = useConfigStore();
  const [state, setState] = useState<{ busy: boolean; msg: string; ok: boolean }>({ busy: false, msg: "", ok: true });

  async function doSave() {
    setState({ busy: true, msg: "", ok: true });
    const res = await save();
    if (res.ok) {
      setState({ busy: false, ok: true, msg: mode === "cloud" ? "Published. Your site is updated." : "Saved in this browser." });
      setTimeout(() => setState((s) => ({ ...s, msg: "" })), 3500);
    } else {
      setState({ busy: false, ok: false, msg: res.error });
    }
  }

  if (!dirty && !state.msg) return null;
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 px-4 py-3 backdrop-blur" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <p role="status" className={cn("text-sm font-semibold", state.ok ? "" : "text-accent2")}>{state.msg || "You have unsaved changes."}</p>
        {dirty ? (
          <div className="flex gap-2">
            <button type="button" className="btn btn--outline btn--sm" onClick={discard} disabled={state.busy}><Undo2 /> Discard</button>
            <button type="button" className="btn btn--primary btn--sm" onClick={doSave} disabled={state.busy}>
              {state.busy ? <Loader2 className="animate-spin" /> : <Save />} {mode === "cloud" ? "Publish changes" : "Save changes"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Shell() {
  const [open, setOpen] = useState(false);
  const { logout } = useAuth();
  const { mode, dirty } = useConfigStore();
  const { pathname } = useLocation();
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-0.5">
      {NAV.map(({ to, label, icon: I, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex items-center gap-3 rounded-[var(--radius-2)] px-3 py-2.5 text-sm font-semibold no-underline transition-colors", isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary")}>
          <I className="h-4 w-4 shrink-0" /> {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="admin-scope min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" className="btn btn--outline btn--sm" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /> Menu</button>
        <span className="truncate text-sm font-bold">{current?.label ?? "Admin"}</span>
        <Link to="/" className="btn btn--ghost btn--sm"><ExternalLink /> Site</Link>
      </header>

      {open ? <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setOpen(false)} /> : null}
      <aside className={cn("fixed inset-y-0 start-0 z-50 w-72 overflow-y-auto border-e border-border bg-card p-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 rtl:lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full")} data-lenis-prevent>
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2 px-2">
            <Settings2 className="h-5 w-5 text-accent" />
            <span className="text-base font-bold text-primary">Admin panel</span>
          </div>
          <button type="button" className="btn btn--ghost btn--icon btn--sm lg:hidden" style={{ width: "2rem", minHeight: "2rem" }} aria-label="Close menu" onClick={() => setOpen(false)}><X /></button>
        </div>
        <div className="mb-4 rounded-[var(--radius-2)] bg-secondary px-3 py-2 text-xs font-semibold text-muted-foreground">
          {mode === "cloud" ? "Supabase connected · saves go live for everyone" : "Local mode · Supabase not connected, saves stay in this browser"}
        </div>
        {nav}
        <div className="mt-6 flex flex-col gap-1 border-t border-border pt-4">
          <Link to="/" className="flex items-center gap-3 rounded-[var(--radius-2)] px-3 py-2.5 text-sm font-semibold text-foreground no-underline hover:bg-secondary"><ExternalLink className="h-4 w-4" /> {dirty ? "Preview site" : "View site"}</Link>
          <button type="button" onClick={logout} className="flex items-center gap-3 rounded-[var(--radius-2)] px-3 py-2.5 text-start text-sm font-semibold hover:bg-secondary"><LogOut className="h-4 w-4" /> Sign out</button>
        </div>
      </aside>

      <main className="min-w-0 px-4 pb-32 pt-6 sm:px-8 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={<div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>}>
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="branding" element={<Branding />} />
              <Route path="appearance" element={<Appearance />} />
              <Route path="effects" element={<Effects />} />
              <Route path="navigation" element={<NavigationPage />} />
              <Route path="home" element={<HomeEditor />} />
              <Route path="producers" element={<Producers />} />
              <Route path="categories" element={<Categories />} />
              <Route path="highlights" element={<Highlights />} />
              <Route path="pages" element={<PagesText />} />
              <Route path="points" element={<Points />} />
              <Route path="partners" element={<Partners />} />
              <Route path="data" element={<DataPage />} />
              <Route path="security" element={<Security />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </Suspense>
        </div>
      </main>
      <SaveBar />
    </div>
  );
}

export default function AdminApp() {
  const { authed, mustChange, checking } = useAuth();
  if (checking) return <div className="admin-scope min-h-screen" aria-busy="true" />;
  if (!authed) return <Login />;
  if (mustChange) return <ForceChange />;
  return <Shell />;
}
