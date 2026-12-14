import { useEffect, useState } from "react";
import { Check, ChevronRight, Compass, History, Palette, RotateCcw, ScanLine, ShieldCheck, Ticket, UserRound } from "lucide-react";
import { Page } from "@/components/Page";
import { Badge } from "@/components/ui/bits";
import { Button } from "@/components/ui/Button";
import VisitorAccountPanel from "@/components/VisitorAccountPanel";
import { useTheme } from "@/components/Runtime";
import { useConfig } from "@/config/store";
import { useVisitorAuth } from "@/lib/visitorAuth";
import { loadPassData } from "@/lib/visitorData";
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
  const [name, setName] = useState(() => safeLocalGet(NAME_KEY) ?? "");
  const [count, setCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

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

          <section className="profile-activity" aria-labelledby="activity-title">
            <div className="profile-section-heading"><div><p className="profile-kicker">YOUR EXPLORATION</p><h2 id="activity-title">A quick read on the journey.</h2></div><ShieldCheck className="profile-section-heading__icon" /></div>
            <div className="profile-activity__grid"><div><span>Liwa Points</span><strong>{total}</strong></div><div><span>Check-ins</span><strong>{count}</strong></div><div className="profile-activity__links"><Button to="/pass" variant="outline" size="sm"><Ticket /> Open My Pass <ChevronRight /></Button><Button to="/check-ins" variant="ghost" size="sm"><History /> View history <ChevronRight /></Button></div></div>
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
