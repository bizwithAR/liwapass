import { useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { useConfigStore } from "@/config/store";
import { ICON_NAMES, Icon } from "@/components/icons";
import type { IconName } from "@/config/types";
import { cn } from "@/lib/utils";

export function Card({ title, description, children, actions, className }: { title?: string; description?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={cn("card-surface p-5 sm:p-6", className)}>
      {title || actions ? (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title ? <h2 className="text-base font-bold text-primary">{title}</h2> : null}
            {description ? <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 }) {
  return <div className={cn("grid gap-4", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-2 lg:grid-cols-3")}>{children}</div>;
}

function Label({ id, label, hint }: { id: string; label: string; hint?: string }) {
  return (
    <>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-foreground">{label}</label>
      {hint ? <p className="-mt-1 mb-1.5 text-xs leading-5 text-muted-foreground">{hint}</p> : null}
    </>
  );
}

type TextProps = { label: string; value: string; onChange: (v: string) => void; hint?: string; placeholder?: string; multiline?: boolean; rows?: number; type?: string; className?: string };
export function TextField({ label, value, onChange, hint, placeholder, multiline, rows = 3, type = "text", className }: TextProps) {
  const id = useId();
  return (
    <div className={className}>
      <Label id={id} label={label} hint={hint} />
      {multiline ? (
        <textarea id={id} className="field" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="field" type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

export function NumberField({ label, value, onChange, hint, min, max, step = 1, className }: { label: string; value: number | null; onChange: (v: number) => void; hint?: string; min?: number; max?: number; step?: number; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <Label id={id} label={label} hint={hint} />
      <input id={id} className="field" type="number" inputMode="decimal" value={value ?? ""} min={min} max={max} step={step} onChange={(e) => e.target.value !== "" && onChange(Number(e.target.value))} />
    </div>
  );
}

export function SelectField<T extends string>({ label, value, onChange, options, hint, className }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; hint?: string; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <Label id={id} label={label} hint={hint} />
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 rounded-[var(--radius-3)] border border-border bg-background/60 px-4 py-3">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-semibold">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{hint}</span> : null}
      </label>
      <button id={id} type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors", checked ? "border-primary bg-primary" : "border-input bg-secondary")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full shadow transition-all", checked ? "start-[1.4rem] bg-primary-foreground" : "start-0.5 bg-card")} />
      </button>
    </div>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const valid = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold">{label}</label>
      <div className="flex items-center gap-2">
        <input id={id} type="color" className="field" value={valid ? value : "#000000"} onChange={(e) => onChange(e.target.value)} />
        <input aria-label={`${label} hex`} className="field font-mono text-xs uppercase" value={value} maxLength={7} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

export function IconSelect({ label, value, onChange }: { label: string; value: IconName; onChange: (v: IconName) => void }) {
  const id = useId();
  return (
    <div>
      <Label id={id} label={label} />
      <div className="flex items-center gap-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-2)] bg-secondary text-primary"><Icon name={value} className="h-5 w-5" /></span>
        <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value as IconName)}>
          {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
    </div>
  );
}

export function ImageField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const { uploadImage, mode } = useConfigStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isData = value.startsWith("data:");

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <Label id={id} label={label} hint={hint} />
      <div className="flex gap-3">
        <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-3)] border border-border bg-secondary">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-muted-foreground" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input id={id} className="field" value={isData ? "(uploaded image)" : value} readOnly={isData} placeholder="Paste an image link (https://…)" onChange={(e) => onChange(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn--outline btn--sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} Upload
            </button>
            {value ? <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange("")}><X /> Remove</button> : null}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </div>
          {mode === "local" && isData ? <p className="text-xs text-muted-foreground">Stored in this browser only. Connect Supabase so uploads are stored online.</p> : null}
          {error ? <p className="text-xs font-semibold text-accent2" role="alert">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function ItemShell({ title, subtitle, index, count, onMove, onDelete, children, defaultOpen = false, leading }: { title: string; subtitle?: string; index: number; count: number; onMove?: (to: number) => void; onDelete?: () => void; children: ReactNode; defaultOpen?: boolean; leading?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-[var(--radius-3)] border border-border bg-background/50">
      <div className="flex items-center gap-2 p-2.5">
        {leading}
        <button type="button" className="min-w-0 flex-1 rounded-[var(--radius-2)] px-2 py-1.5 text-start hover:bg-secondary" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="block truncate text-sm font-bold">{title || "Untitled"}</span>
          {subtitle ? <span className="block truncate text-xs text-muted-foreground">{subtitle}</span> : null}
        </button>
        {onMove ? (
          <>
            <button type="button" className="btn btn--ghost btn--icon btn--sm" style={{ width: "2rem", minHeight: "2rem" }} aria-label="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp /></button>
            <button type="button" className="btn btn--ghost btn--icon btn--sm" style={{ width: "2rem", minHeight: "2rem" }} aria-label="Move down" disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown /></button>
          </>
        ) : null}
        {onDelete ? (
          <button type="button" className="btn btn--danger btn--icon btn--sm" style={{ width: "2rem", minHeight: "2rem" }} aria-label={`Delete ${title}`} onClick={() => { if (window.confirm(`Delete “${title || "this item"}”?`)) onDelete(); }}><Trash2 /></button>
        ) : null}
      </div>
      {open ? <div className="space-y-4 border-t border-border p-4">{children}</div> : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "ok"; children: ReactNode }) {
  return (
    <div role={tone === "warn" ? "alert" : "status"} className={cn("rounded-[var(--radius-3)] border px-4 py-3 text-sm leading-6", tone === "warn" ? "border-accent2/40 bg-accent2/10" : tone === "ok" ? "border-success/40 bg-success/10" : "border-accent/40 bg-highlight text-highlight-foreground")}>
      {children}
    </div>
  );
}
