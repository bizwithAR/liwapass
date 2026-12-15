import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase, upload } from "../lib/client";

const categories = ["Food & Beverage", "Hospitality", "Retail", "Tourism & Experiences", "Culture & Heritage", "Activities & Entertainment", "Other"];
const emirates = ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"];
const steps = ["Business", "Location", "Presentation"];
type FormKey = "name" | "category" | "short" | "full" | "phone" | "email" | "website" | "country" | "emirate" | "area" | "street" | "lat" | "lng" | "hours";
type BusinessForm = Record<FormKey, string>;
type FieldOptions = { type?: string; req?: boolean; maxLength?: number; step?: string; area?: boolean };

const initialForm: BusinessForm = {
  name: "", category: categories[0]!, short: "", full: "", phone: "", email: "", website: "",
  country: "United Arab Emirates", emirate: "Sharjah", area: "", street: "", lat: "", lng: "", hours: "",
};

export default function Onboarding({ session }: { session: Session }) {
  const navigate = useNavigate();
  const userId = session.user.id;
  const invitationCode = sessionStorage.getItem("liwa_invite");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<BusinessForm>(() => ({ ...initialForm, email: session.user.email ?? "" }));
  const [files, setFiles] = useState<{ logo?: File; cover?: File }>({});
  const previews = useMemo(() => ({ logo: files.logo ? URL.createObjectURL(files.logo) : "", cover: files.cover ? URL.createObjectURL(files.cover) : "" }), [files]);
  useEffect(() => () => { if (previews.logo) URL.revokeObjectURL(previews.logo); if (previews.cover) URL.revokeObjectURL(previews.cover); }, [previews]);

  const set = (key: FormKey, value: string) => setForm((previous) => ({ ...previous, [key]: value }));
  const field = (key: FormKey, label: string, options: FieldOptions = {}) => <label className="fld" key={key}>{label}{options.area
    ? <textarea rows={3} value={form[key]} onChange={(event) => set(key, event.target.value)} required={options.req !== false} maxLength={options.maxLength} />
    : <input type={options.type ?? "text"} value={form[key]} onChange={(event) => set(key, event.target.value)} required={options.req !== false} maxLength={options.maxLength} step={options.step} />}</label>;
  const select = (key: FormKey, label: string, choices: string[]) => <label className="fld" key={key}>{label}<select value={form[key]} onChange={(event) => set(key, event.target.value)}>{choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}</select></label>;

  function pick(kind: "logo" | "cover", file: File | undefined) {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type) || file.size > 3 * 1024 * 1024) {
      setError("Images must be PNG, JPG or WebP under 3 MB.");
      return;
    }
    setError(""); setFiles((previous) => ({ ...previous, [kind]: file }));
  }
  const imageField = (kind: "logo" | "cover", label: string) => <div className="fld" key={kind}>{label}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => pick(kind, event.target.files?.[0])} />{previews[kind] && <img className="prev" src={previews[kind]} alt={`${label} preview`} />}</div>;

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setStep((current) => Math.min(2, current + 1));
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const logoUrl = files.logo ? await upload(files.logo, userId, "logo") : null;
      const coverUrl = files.cover ? await upload(files.cover, userId, "cover") : null;
      if (!invitationCode) throw new Error("Your partner invitation is missing. Verify an invitation code before continuing.");
      const { data, error: rpcError } = await supabase.rpc("create_business", {
        p_code: invitationCode,
        p_business: {
          name: form.name.trim(), category: form.category, short_description: form.short.trim(), description: form.full.trim(),
          phone: form.phone.trim(), email: form.email.trim(), website: form.website.trim() || null,
          logo_url: logoUrl, cover_image_url: coverUrl,
        },
        p_location: {
          country: form.country.trim(), emirate: form.emirate, area: form.area.trim(), address: form.street.trim(),
          latitude: form.lat || null, longitude: form.lng || null, opening_hours: form.hours.trim(),
        },
      });
      if (rpcError) throw rpcError;
      if (!data) throw new Error("The server did not confirm business creation.");
      sessionStorage.removeItem("liwa_invite");
      navigate("/business/dashboard", { replace: true });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong. Try again.";
      setError(/row-level security|invitation/i.test(message) ? "This account needs a valid partner invitation. Return to partner login and verify an invitation code." : message);
    } finally { setBusy(false); }
  }

  if (!invitationCode) return <Navigate to="/business/login" replace />;

  return <div className="center auth"><div className="glass card wide">
    <ol className="steps">{steps.map((label, index) => <li key={label} className={index <= step ? "on" : ""}>{label}</li>)}</ol>
    <form onSubmit={step < 2 ? next : create}>
      {step === 0 && <>{field("name", "Business name", { maxLength: 120 })}{select("category", "Category", categories)}{field("short", "Short description", { maxLength: 160 })}{field("full", "Full description", { area: true, req: false, maxLength: 5000 })}{field("phone", "Contact phone", { type: "tel", maxLength: 40 })}{field("email", "Business email", { type: "email", maxLength: 254 })}{field("website", "Website (optional)", { type: "url", req: false, maxLength: 500 })}</>}
      {step === 1 && <>{field("country", "Country", { maxLength: 100 })}{select("emirate", "Emirate", emirates)}{field("area", "Area", { maxLength: 120 })}{field("street", "Street address", { maxLength: 300 })}
        <div className="row">{field("lat", "Latitude", { type: "number", step: "any", req: false })}{field("lng", "Longitude", { type: "number", step: "any", req: false })}</div></>}
      {step === 2 && <>{imageField("cover", "Cover image")}{imageField("logo", "Business logo")}{field("hours", "Opening hours (e.g. Daily 9am to 10pm)", { req: false, maxLength: 500 })}</>}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row end">{step > 0 && <button type="button" className="pbtn ghost" onClick={() => setStep((current) => Math.max(0, current - 1))}>Back</button>}
        <button className="pbtn" disabled={busy}>{step < 2 ? "Continue" : busy ? "Creating…" : "Create business"}</button></div>
    </form>
  </div></div>;
}
