import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { ChevronUp, X } from "lucide-react";
import { useConfig } from "@/config/store";
import { Icon } from "@/components/icons";
import { onIslandNotice, type IslandNotice } from "@/lib/islandBus";
import type { NavItem } from "@/config/types";
import { cn } from "@/lib/utils";

const spring = { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.9 };
const swap = {
  initial: { opacity: 0, scale: 0.88, filter: "blur(8px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.88, filter: "blur(8px)" },
};

function isActivePath(item: NavItem, pathname: string) {
  if (item.path === "/") return pathname === "/";
  return pathname === item.path || pathname.startsWith(item.path + "/");
}

function useIsDesktop() {
  const [yes, setYes] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(min-width: 1024px) and (pointer: fine)").matches);
  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px) and (pointer: fine)");
    const on = () => setYes(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return yes;
}

export function MorphIsland() {
  const { effects, navigation } = useConfig();
  const { pathname } = useLocation();
  const items = useMemo(() => navigation.filter((n) => n.enabled && n.island), [navigation]);
  const allVisible = useMemo(() => navigation.filter((n) => n.enabled), [navigation]);
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<IslandNotice | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const expanded = (desktop && effects.island.desktopMode === "expanded") || open;
  // The page we're on, even if it isn't one of the island's own items (e.g. /producers).
  const here = useMemo(
    () => [...allVisible].filter((i) => isActivePath(i, pathname)).sort((a, b) => b.path.length - a.path.length)[0],
    [allVisible, pathname],
  );
  const activeInIsland = here && items.some((i) => i.id === here.id) ? here : undefined;
  const active = here ?? items[0];
  const top = effects.island.position === "top";

  // Collapse after navigating.
  useEffect(() => setOpen(false), [pathname]);

  // Collapse on outside tap / Escape.
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (shellRef.current && !shellRef.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  // Notifications (e.g. check-in success).
  useEffect(() => {
    if (!effects.island.notifications) return;
    return onIslandNotice((n) => {
      setNotice(n);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setNotice(null), n.ttl ?? 3800);
    });
  }, [effects.island.notifications]);

  if (!items.length) return null;

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      <div ref={shellRef} className="island-shell no-print" data-position={effects.island.position}>
        <LayoutGroup>
          <motion.div layout className="island" style={{ borderRadius: expanded && !notice ? 30 : 28 }} role="navigation" aria-label="Main">
            <AnimatePresence mode="popLayout" initial={false}>
              {notice ? (
                <motion.div key="notice" layout="position" {...swap} className="flex items-center gap-3 py-2.5 pe-3 ps-2.5" role="status" aria-live="polite">
                  <span className="metal-surface metal-surface--always flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                    <Icon name={notice.icon ?? "sparkles"} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{notice.title}</span>
                    {notice.text ? <span className="block max-w-[14rem] truncate text-xs opacity-70">{notice.text}</span> : null}
                  </span>
                  <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="ms-1 flex h-7 w-7 items-center justify-center rounded-full opacity-70 hover:opacity-100">
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ) : expanded ? (
                <motion.ul key="nav" layout="position" {...swap} className="m-0 flex list-none items-stretch gap-0.5 p-1.5">
                  {items.map((item) => {
                    const current = activeInIsland?.id === item.id;
                    return (
                      <li key={item.id} className="flex">
                        <NavLink to={item.path} end={item.path === "/"} className="island-item" aria-current={current ? "page" : undefined}>
                          {current ? <motion.span layoutId="island-chip" className="island-chip metal-surface metal-surface--always" transition={spring} /> : null}
                          <Icon name={item.icon} />
                          <span>{item.label}</span>
                        </NavLink>
                      </li>
                    );
                  })}
                  {open && !(desktop && effects.island.desktopMode === "expanded") ? (
                    <li className="flex">
                      <button type="button" className="island-item" aria-label="Collapse menu" onClick={() => setOpen(false)}>
                        <ChevronUp className={cn("transition-transform", top ? "" : "rotate-180")} />
                      </button>
                    </li>
                  ) : null}
                </motion.ul>
              ) : (
                <motion.button
                  key="compact"
                  layout="position"
                  {...swap}
                  type="button"
                  aria-expanded={false}
                  aria-label={`${active?.label ?? "Menu"} — open navigation`}
                  onClick={() => setOpen(true)}
                  className="flex items-center gap-2.5 py-2 pe-4 ps-2"
                >
                  <span className="metal-surface metal-surface--always flex h-9 w-9 items-center justify-center rounded-full">
                    <Icon name={active?.icon ?? "home"} className="h-[1.05rem] w-[1.05rem]" />
                  </span>
                  <span className="text-sm font-bold">{active?.label}</span>
                  <span className="flex gap-1 ps-1" aria-hidden="true">
                    {items.map((i) => (
                      <span key={i.id} className={cn("h-1.5 rounded-full transition-all", i.id === active?.id ? "w-4 bg-current" : "w-1.5 bg-current opacity-30")} />
                    ))}
                  </span>
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      </div>
    </MotionConfig>
  );
}

/** Plain bottom bar used when the island is switched off in the admin panel. */
export function ClassicNav() {
  const { navigation } = useConfig();
  const { pathname } = useLocation();
  const items = navigation.filter((n) => n.enabled && n.island);
  if (!items.length) return null;
  return (
    <nav className="classic-nav no-print" aria-label="Main">
      <ul className="mx-auto m-0 grid max-w-xl list-none gap-1 p-0" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
        {items.map((item) => {
          const current = isActivePath(item, pathname);
          return (
            <li key={item.id}>
              <Link
                to={item.path}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-[var(--radius-3)] px-1 py-2 text-[0.68rem] font-bold no-underline transition-colors",
                  current ? "bg-secondary text-primary" : "text-muted-foreground hover:text-primary",
                )}
              >
                <Icon name={item.icon} className="h-[1.15rem] w-[1.15rem]" />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
