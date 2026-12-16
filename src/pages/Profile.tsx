import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Check, ChevronRight, Compass, History, Palette, RotateCcw, ScanLine, ShieldCheck, Sparkles, Ticket, UserRound } from "lucide-react";
import { Page } from "@/components/Page";
import { Badge } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import { SafeImage } from "@/components/ui/SafeImage";
import VisitorAccountPanel from "@/components/VisitorAccountPanel";
import { useTheme } from "@/components/Runtime";
import { useConfig } from "@/config/store";
import { useVisitorAuth } from "@/lib/visitorAuth";
import { loadPassData } from "@/lib/visitorData";
import { resolveSavedDiscovery, useSavedDiscoveries } from "@/lib/savedDiscoveries";
import { usePublicBusinesses } from "@/lib/publicBusinesses";
import { safeLocalGet, safeLocalRemove, safeLocalSet } from "@/lib/utils";

const NAME_KEY = "liwa:profile-name";
function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "G";
  return parts.slice(0, 2).map((part) => part[0]!.toUpperCase()).join("");
}

export default function Profile() {
  const config = useConfig();
  const copy = config.pages["profile"]!;
  const { themes, theme, visitorChoice, setVisitorTheme, canChoose } = useTheme();
  const { user, profile, saveProfile } = useVisitorAuth();
  const { items: savedRefs, loading: savedLoading, error: savedError, remove: removeDiscovery, refresh: refreshSaved } = useSavedDiscoveries();
  const businessFeed = usePublicBusinesses();
  const savedItems = savedRefs.map((item) => resolveSavedDiscovery(item, config, businessFeed.businesses));
  const hasSavedBusinesses = savedRefs.some((item) => item.item_type === "business");
  const savedDetailsLoading = savedLoading || (hasSavedBusinesses && (businessFeed.status === "idle" || businessFeed.status === "loading"));
  const [name, setName] = useState(() => safeLocalGet(NAME_KEY) ?? "");
  const [count, setCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState("");
  const [savedActionError, setSavedActionError] = useState("");

  useEffect(() => {
    if (!user) {
      setName(safeLocalGet(NAME_KEY) ?? "");
      setCount(0);
      setTotal(0);
      return;
    }
    if (profile) {
      setName(profile.display_name ?? "");
      setVisitorTheme(profile.theme_id);
    }
  }, [user, profile]);

  useEffect(() => {
    let active = true;
    if (!user) return () => { active = false; };
    void loadPassData(user.id, config).then((data) => {
      if (!active) return;
      setCount(data.checkIns.length);
      setTotal(data.total);
    }).catch((err: unknown) => {
      if (active) setNotice(err instanceof Error ? err.message : "Could not load account activity.");
    });
    return () => { active = false; };
  }, [user, config]);

  function updateName(value: string) {
    setName(value);
    safeLocalSet(NAME_KEY, value);
    setNotice("");
  }

  async function saveCurrentProfile() {
    if (!user) return;
    setSaving(true);
    const error = await saveProfile(name, visitorChoice ?? theme.id);
    setSaving(false);
    setNotice(error ?? "Profile saved to your account.");
  }

  async function resetPreferences() {
    if (!window.confirm(user
      ? "Reset your saved name and appearance preference on this account? Your check-ins and points will not be deleted."
      : "Reset your saved name and appearance preference on this device?")) return;
    safeLocalRemove(NAME_KEY);
    setName("");
    setVisitorTheme(null);
    if (user) {
      setSaving(true);
      const error = await saveProfile("", null);
      setSaving(false);
      setNotice(error ?? "Profile and appearance preferences reset.");
    } else {
      setNotice("Profile and appearance preferences reset on this device.");
    }
  }

  async function chooseTheme(id: string) {
    setVisitorTheme(id);
    setNotice("");
    if (user) {
      setSaving(true);
      const error = await saveProfile(name, id);
      setSaving(false);
      setNotice(error ?? "Appearance preference saved to your account.");
    }
  }

  async function removeSavedItem(itemType: "destination" | "experience" | "business", itemId: string) {
    const key = `${itemType}:${itemId}`;
    setRemovingId(key);
    setSavedActionError("");
    try {
      await removeDiscovery(itemType, itemId);
    } catch (err) {
      setSavedActionError(err instanceof Error ? err.message : "Could not remove this saved discovery.");
    } finally {
      setRemovingId("");
    }
  }

  return (
    <Page title="Profile">
      <section className="profile-page">
        <div className="profile-page__inner">
          <header className="profile-header">
            <div><Badge><UserRound className="h-3 w-3" /> {copy["badge"]}</Badge><p className="profile-header__edition">YOUR LIWA PASS ACCOUNT</p><h1>{name ? `Hello, ${name}.` : copy["title"]}</h1><p>{copy["text"]}</p></div>
            <div className="profile-header__mark"><Compass /></div>
          </header>

          <section className="profile-identity" aria-labelledby="identity-title">
            <div className="profile-identity__avatar" aria-hidden="true">{initials(name)}</div>
            <div className="profile-identity__main">
              <div className="profile-identity__status"><span className="profile-guest-dot" /> {user ? `Signed in · ${user.email}` : "Guest visitor · This device only"}</div>
              <h2 id="identity-title">Make the pass yours.</h2>
              <label htmlFor="pname">Display name</label>
              <input id="pname" className="field" value={name} maxLength={40} placeholder="Add your name" onChange={(event) => updateName(event.target.value)} />
              <p>{user ? "Your name is stored with your Liwa Pass account." : "Your name is saved only in this browser until you create or sign in to an account."}</p>
              {user ? <Button className="mt-3" variant="outline" onClick={saveCurrentProfile} disabled={saving}>Save profile</Button> : null}
            </div>
          </section>

          <VisitorAccountPanel />

          <section className="profile-activity" aria-labelledby="saved-discoveries-title">
            <div className="profile-section-heading">
              <div><p className="profile-kicker">YOUR BOOKMARKS</p><h2 id="saved-discoveries-title">Saved Discoveries</h2><p>Keep destinations, experiences and local businesses close at hand.</p></div>
              <Bookmark className="profile-section-heading__icon" />
            </div>
            {!user ? (
              <div className="mt-6 rounded-[var(--radius-3)] border border-border bg-card p-5 text-sm leading-6 text-muted-foreground">
                <p>Sign in using the account panel above to save discoveries to your Liwa Pass account.</p>
                <Button to="/" variant="outline" size="sm" className="mt-4">Explore Liwa</Button>
              </div>
            ) : savedDetailsLoading ? (
              <p className="mt-6 text-sm text-muted-foreground" role="status" aria-busy="true">Loading saved discoveries…</p>
            ) : savedError ? (
              <div className="mt-6 rounded-[var(--radius-3)] border border-border bg-card p-5 text-sm text-muted-foreground" role="alert">
                <p>Saved discoveries could not be loaded: {savedError}</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={refreshSaved}>Try again</Button>
              </div>
            ) : savedItems.length === 0 ? (
              <div className="mt-6 rounded-[var(--radius-3)] border border-border bg-card p-5 text-sm text-muted-foreground">
                <p>You haven’t saved any discoveries yet. Browse Explore and use the bookmark icon to keep something for later.</p>
                <Button to="/" variant="outline" size="sm" className="mt-4">Explore Liwa</Button>
              </div>
            ) : (
              <>
                {businessFeed.error && hasSavedBusinesses ? <p className="mt-5 text-xs text-muted-foreground" role="status">Some business details are temporarily unavailable; saved references remain on your account.</p> : null}
                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {savedItems.map((item) => {
                    const key = `${item.ref.item_type}:${item.ref.item_id}`;
                    return (
                      <article key={key} className="overflow-hidden rounded-[var(--radius-3)] border border-border bg-card shadow-[var(--shadow-card)]">
                        <div className="h-40 overflow-hidden bg-secondary"><SafeImage src={item.image || undefined} alt={item.name} className="h-full w-full object-cover" /></div>
                        <div className="p-4">
                          <p className="text-xs font-bold uppercase tracking-[.08em] text-accent2">{item.category}</p>
                          <h3 className="mt-1.5 text-lg font-semibold text-primary"><Link to={item.href} className="text-inherit no-underline hover:underline">{item.name}</Link></h3>
                          <p className="mt-2 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-muted-foreground">{item.description}</p>
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <Button to={item.href} variant="outline" size="sm">Open</Button>
                            <button type="button" className="rounded-full px-3 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-primary disabled:opacity-50" disabled={removingId === key} onClick={() => { void removeSavedItem(item.ref.item_type, item.ref.item_id); }}>
                              {removingId === key ? "Removing…" : "Remove bookmark"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {savedActionError ? <p className="mt-4 text-sm text-destructive" role="alert">{savedActionError}</p> : null}
              </>
            )}
          </section>

          <section className="profile-activity" aria-labelledby="activity-title">
            <div className="profile-section-heading"><div><p className="profile-kicker">YOUR EXPLORATION</p><h2 id="activity-title">A quick read on the journey.</h2></div><ShieldCheck className="profile-section-heading__icon" /></div>
            <div className="profile-activity__grid"><div><span>Liwa Points</span><strong>{total}</strong></div><div><span>Check-ins</span><strong>{count}</strong></div><div className="profile-activity__links"><Button to="/pass" variant="outline" size="sm"><Ticket /> Open My Pass <ChevronRight /></Button><Button to="/check-ins" variant="ghost" size="sm"><History /> View history <ChevronRight /></Button><Button to="/side-quests" variant="outline" size="sm"><Sparkles /> Side Quests <ChevronRight /></Button></div></div>
          </section>

          {canChoose ? (
            <section className="profile-appearance" aria-labelledby="appearance-title">
              <div className="profile-section-heading"><div><p className="profile-kicker">SET THE MOOD</p><h2 id="appearance-title">Choose your landscape.</h2><p>{user ? "Your appearance choice is saved to your account." : "Your appearance choice is saved locally on this device."}</p></div><Palette className="profile-section-heading__icon" /></div>
              <div className="profile-theme-grid">
                {themes.map((option) => (
                  <button key={option.id} type="button" aria-pressed={option.id === theme.id} className="profile-theme" onClick={() => { void chooseTheme(option.id); }}>
                    <span className="profile-theme__swatches">{[option.colors.background, option.colors.card, option.colors.primary, option.colors.accent].map((color, index) => <span key={index} style={{ background: color }} />)}</span>
                    <span className="profile-theme__label"><span>{option.name}</span>{option.id === theme.id ? <Check /> : null}</span>
                    <small>{option.id === theme.id ? "Active theme" : "Select theme"}</small>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="profile-privacy" aria-labelledby="privacy-title">
            <div className="profile-section-heading"><div><p className="profile-kicker">ACCOUNT &amp; PRIVACY</p><h2 id="privacy-title">You stay in control.</h2></div><ShieldCheck className="profile-section-heading__icon" /></div>
            <div className="profile-privacy__grid"><div><p>{user ? "Your data is account-based" : copy["guestTitle"]}</p><span>{user ? "Profile preferences, check-ins, point transactions and reward requests are retrieved from the current Liwa Pass Supabase project." : copy["guestText"]}</span><small>{user ? "Database row-level security limits private records to their owner. Points and reward changes are recorded through server-side database functions." : "Sign in to save account data and earn points. Local guest activity is not converted into account transactions."}</small></div><div className="profile-privacy__actions"><Button to="/scan"><ScanLine /> Open scanner</Button><Button to="/check-ins" variant="outline">View check-in history</Button><Button variant="ghost" onClick={() => { void resetPreferences(); }} disabled={saving}><RotateCcw /> Reset profile &amp; appearance</Button></div></div>
            {notice ? <p className="profile-notice" role="status">{notice}</p> : null}
          </section>
        </div>
      </section>
    </Page>
  );
}
