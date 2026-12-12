import { Outlet, useLocation, Link } from "react-router-dom";
import { Globe2, Palette as PaletteIcon, Check, ArrowLeft, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useConfig, useConfigStore } from "@/config/store";
import { Icon } from "@/components/icons";
import { useTheme } from "@/components/Runtime";
import { ClassicNav, MorphIsland } from "./MorphIsland";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  const { site } = useConfig();
  return (
    <Link to="/" className={cn("group flex items-center gap-3 no-underline", className)} aria-label={`${site.name} home`}>
      <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground shadow-sm transition-transform group-hover:-rotate-6">
        {site.logoUrl ? <img src={site.logoUrl} alt="" className="h-full w-full object-cover" /> : <Icon name={site.logoIcon} className="h-5 w-5" />}
      </span>
      <span>
        <span className="block font-serif text-xl font-semibold tracking-[-0.03em] text-primary">{site.name}</span>
        {site.tagline ? <span className="hidden text-[0.68rem] font-bold tracking-[0.04em] text-muted-foreground sm:block">{site.tagline}</span> : null}
      </span>
    </Link>
  );
}

function ThemeMenu() {
  const { themes, theme, setVisitorTheme, canChoose, visitorChoice } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  if (!canChoose) return null;
  return (
    <div ref={ref} className="relative">
      <button type="button" className="btn btn--outline btn--pill btn--icon" style={{ minHeight: "2.5rem", width: "2.5rem" }} aria-label="Change theme" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <PaletteIcon />
      </button>
      {open ? (
        <div className="card-surface absolute end-0 top-12 z-50 w-64 p-2" style={{ boxShadow: "var(--shadow-modal)" }} role="menu">
          <p className="px-2 pb-1 pt-1.5 text-xs font-bold text-muted-foreground">Theme</p>
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              role="menuitemradio"
              aria-checked={t.id === theme.id}
              onClick={() => {
                setVisitorTheme(t.id);
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-[var(--radius-2)] px-2 py-2 text-start text-sm font-semibold hover:bg-secondary"
            >
              <span className="flex h-6 w-10 shrink-0 overflow-hidden rounded-full border border-border">
                {[t.colors.background, t.colors.primary, t.colors.accent].map((c, i) => (
                  <span key={i} className="h-full flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="flex-1 truncate">{t.name}</span>
              {t.id === theme.id ? <Check className="h-4 w-4 text-accent" /> : null}
            </button>
          ))}
          {visitorChoice ? (
            <button type="button" onClick={() => { setVisitorTheme(null); setOpen(false); }} className="mt-1 w-full rounded-[var(--radius-2)] px-2 py-2 text-start text-xs font-bold text-muted-foreground hover:bg-secondary">
              Use the site default
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const { navigation, language } = useConfig();
  const { pathname } = useLocation();
  const [rtl, setRtl] = useState(() => document.documentElement.dir === "rtl");
  const links = navigation.filter((n) => n.enabled && n.header);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = rtl ? "ar" : "en";
    root.dir = rtl ? "rtl" : "ltr";
  }, [rtl]);

  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8 lg:px-10">
      <Logo />
      <div className="flex items-center gap-2">
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((l) => {
            const current = l.path === "/" ? pathname === "/" : pathname === l.path || pathname.startsWith(l.path + "/");
            return (
              <Link
                key={l.id}
                to={l.path}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[0.8rem] font-bold no-underline transition-colors",
                  current ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary hover:text-primary",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <ThemeMenu />
        {language.rtlToggle ? (
          <button
            type="button"
            className="btn btn--outline btn--pill btn--sm"
            style={{ minHeight: "2.5rem" }}
            aria-label={rtl ? "Switch to left-to-right layout" : "Switch to right-to-left layout"}
            aria-pressed={rtl}
            onClick={() => setRtl((v) => !v)}
          >
            <Globe2 />
            <span>{rtl ? "EN" : "ع"}</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { site } = useConfig();
  return (
    <footer className="border-t border-border/80 px-5 py-8 sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          {site.name}
          {site.footerLeft ? ` — ${site.footerLeft}` : ""}
        </span>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {site.footerRight}
          {site.showAdminLink ? (
            <Link to="/admin" className="font-bold text-primary underline underline-offset-4">
              Admin
            </Link>
          ) : null}
        </span>
      </div>
    </footer>
  );
}

/** Shown to a signed-in admin who is previewing unsaved changes on the public site. */
function AdminReturnBar() {
  const { dirty } = useConfigStore();
  const { authed } = useAuth();
  if (!authed || !dirty) return null;
  return (
    <div className="no-print fixed inset-x-0 top-0 z-[70] flex justify-center px-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <Link
        to="/admin"
        className="flex items-center gap-2 rounded-full bg-accent2 px-4 py-2 text-xs font-bold text-white no-underline shadow-lg"
        style={{ background: "#b5532f" }}
      >
        <Save className="h-3.5 w-3.5" /> Previewing unsaved changes
        <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5">
          <ArrowLeft className="h-3 w-3" /> Back to admin
        </span>
      </Link>
    </div>
  );
}

export default function SiteLayout() {
  const { effects } = useConfig();
  return (
    <>
      <AdminReturnBar />
      <div className="min-h-screen">
        <Outlet />
      </div>
      {effects.island.enabled ? <MorphIsland /> : <ClassicNav />}
    </>
  );
}
