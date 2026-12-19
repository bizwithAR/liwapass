import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import jsQR from "jsqr";
import { AlertCircle, ArrowRight, Camera, Check, Clock3, MapPin, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { BackLink, Page } from "@/components/Page";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/bits";
import { useConfig } from "@/config/store";
import { findProducerByPayload } from "@/lib/checkins";
import { getJudgeDemoScanPayload, isJudgeDemoQrPayload, JUDGE_DEMO_LOCATION, JUDGE_DEMO_LOCATION_ID, JUDGE_DEMO_PRODUCER_NAME, recordJudgeDemoCheckIn } from "@/lib/demoCheckIn";
import { notifyIsland } from "@/lib/islandBus";
import { usePublishedProducers } from "@/lib/selectors";
import { useVisitorAuth } from "@/lib/visitorAuth";
import { loadPassData, lookupBusinessByToken, recordBusinessCheckIn, recordSecureCheckIn } from "@/lib/visitorData";

/** What the visitor is about to check in to: a site producer, or a partner business from the /business portal. */
type Target = { id: string; name: string; location: string; slug: string; businessToken?: string; demoQrPayload?: string };

/** Partner QR codes hold a link like https://…/scan?code=<token> (a bare token is accepted too). */
function extractBusinessToken(payload: string): string | null {
  const text = payload.trim();
  try {
    const code = new URL(text).searchParams.get("code");
    if (code && /^[a-f0-9]{16,64}$/i.test(code)) return code;
  } catch { /* not a URL */ }
  return /^[a-f0-9]{32}$/i.test(text) ? text : null;
}

type State = "ready" | "requesting" | "camera" | "unavailable" | "verify" | "success" | "failure";
type Detector = { detect: (s: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>> };

export default function Scan() {
  const config = useConfig();
  const copy = config.pages["scan"]!;
  const producers = usePublishedProducers();
  const [state, setState] = useState<State>("ready");
  const [selected, setSelected] = useState<Target | null>(null);
  const [params, setParams] = useSearchParams();
  const initialCode = useRef<string | null>(params.get("code"));
  const [reason, setReason] = useState<"invalid" | "duplicate" | "demoClaimed" | "auth" | "error" | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [awardedPoints, setAwardedPoints] = useState(0);
  const [errorText, setErrorText] = useState("");
  const [demoStarting, setDemoStarting] = useState(false);
  const { user } = useVisitorAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanning = useRef(false);

  const stopCamera = useCallback(() => {
    scanning.current = false;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const handlePayload = useCallback(
    async (payload: string) => {
      stopCamera();
      const demoPayload = payload.trim();
      if (isJudgeDemoQrPayload(demoPayload)) {
        setSelected({ id: JUDGE_DEMO_LOCATION_ID, name: JUDGE_DEMO_PRODUCER_NAME, location: JUDGE_DEMO_LOCATION, slug: "", demoQrPayload: demoPayload });
        setReason(null);
        setState("verify");
        return;
      }
      const p = findProducerByPayload(payload, producers);
      if (p) {
        setSelected({ id: p.id, name: p.name, location: p.location, slug: p.slug });
        setReason(null);
        setState("verify");
        return;
      }
      const token = extractBusinessToken(payload);
      if (token) {
        try {
          const biz = await lookupBusinessByToken(token);
          if (biz) {
            setSelected({ id: `biz:${biz.id}`, name: biz.name, location: biz.location, slug: "", businessToken: token });
            setReason(null);
            setState("verify");
            return;
          }
        } catch { /* fall through to "not recognised" */ }
      }
      setSelected(null);
      setReason("invalid");
      setState("failure");
    },
    [producers, stopCamera],
  );

  // Opened from a partner QR link (…/scan?code=…): go straight to the confirmation step.
  useEffect(() => {
    const code = initialCode.current;
    if (!code) return;
    initialCode.current = null;
    setParams({}, { replace: true });
    void handlePayload(code);
  }, [handlePayload, setParams]);

  const startCamera = useCallback(async () => {
    setState("requesting");
    setReason(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unavailable");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
      streamRef.current = stream;
      setState("camera");
    } catch {
      stopCamera();
      setState("unavailable");
    }
  }, [stopCamera]);

  // Attach the stream and start decoding once the <video> exists.
  useEffect(() => {
    if (state !== "camera" || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video.play().catch(() => undefined);
    scanning.current = true;

    const Ctor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    const detector = Ctor ? new Ctor({ formats: ["qr_code"] }) : null;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let last = 0;

    const tick = async (t: number) => {
      if (!scanning.current) return;
      if (video.readyState >= 2 && t - last > 120) {
        last = t;
        try {
          if (detector) {
            const codes = await detector.detect(video);
            const v = codes[0]?.rawValue;
            if (v) return handlePayload(v);
          } else if (ctx) {
            const scale = Math.min(1, 640 / (video.videoWidth || 640));
            canvas.width = Math.round((video.videoWidth || 640) * scale);
            canvas.height = Math.round((video.videoHeight || 480) * scale);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
            if (code?.data) return handlePayload(code.data);
          }
        } catch {
          /* keep previewing */
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      scanning.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [state, handlePayload]);

  async function confirm() {
    if (!selected) return;
    if (!user) {
      setReason("auth");
      setState("failure");
      return;
    }
    try {
      if (selected.demoQrPayload) {
        const result = await recordJudgeDemoCheckIn(selected.demoQrPayload);
        if (result.alreadyClaimed) {
          setReason("demoClaimed");
          setState("failure");
          return;
        }
        setAwardedPoints(result.points);
        setState("success");
        notifyIsland({ title: `+${result.points} Liwa Points`, text: selected.name, icon: "sparkles" });
        try {
          const pass = await loadPassData(user.id, config);
          setTotal(pass.total);
        } catch {
          setErrorText("Check-in recorded. Open My Liwa Pass to refresh your current balance.");
        }
        return;
      }
      const result = selected.businessToken ? await recordBusinessCheckIn(selected.businessToken) : await recordSecureCheckIn(selected.id);
      const pass = await loadPassData(user.id, config);
      setTotal(pass.total);
      setAwardedPoints(result.points);
      setState("success");
      notifyIsland({ title: `+${result.points} points`, text: selected.name, icon: "sparkles" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "The server could not record this check-in.";
      setErrorText(message);
      setReason(/already checked in|eligibility window/i.test(message) ? "duplicate" : "error");
      setState("failure");
    }
  }

  async function startJudgeDemo() {
    if (demoStarting) return;
    if (!user) {
      setReason("auth");
      setState("failure");
      return;
    }
    setDemoStarting(true);
    setErrorText("");
    try {
      const payload = await getJudgeDemoScanPayload();
      setSelected({ id: JUDGE_DEMO_LOCATION_ID, name: JUDGE_DEMO_PRODUCER_NAME, location: JUDGE_DEMO_LOCATION, slug: "", demoQrPayload: payload });
      setReason(null);
      setState("verify");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not start the judge demo.";
      setErrorText(message);
      setReason(/already .*claimed/i.test(message) ? "demoClaimed" : "error");
      setState("failure");
    } finally {
      setDemoStarting(false);
    }
  }

  function reset() {
    stopCamera();
    setSelected(null);
    setReason(null);
    setErrorText("");
    setState("ready");
  }

  return (
    <Page title="Scan">
      <section className="mx-auto max-w-2xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10 lg:pb-24">
        <BackLink to="/">Back to Explore</BackLink>

        {state === "success" && selected ? (
          <div className="text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success text-success-foreground shadow-lg"><Check className="h-10 w-10" strokeWidth={2.5} /></div>
            <p className="mt-7 text-xs font-bold text-success">Check-in recorded</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary sm:text-5xl">Check-in successful!</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">Your {selected.demoQrPayload ? "demo visit" : "visit"} to <strong className="text-primary">{selected.name}</strong> in {selected.location} has been added to your history.</p>
            <div className="mx-auto mt-8 max-w-sm rounded-[var(--radius-4)] border border-accent/40 bg-highlight p-6 text-highlight-foreground shadow-[var(--shadow-card)]">
              <p className="text-xs font-bold text-accent2">{selected.demoQrPayload ? "Liwa Points earned" : "Points earned"}</p>
              <p className="mt-2 text-5xl font-semibold tracking-[-0.06em]">+{awardedPoints}</p>
              <div className="mt-5 border-t border-accent/30 pt-4 text-sm opacity-85">{total === null ? "Open My Liwa Pass to see your refreshed balance" : <>New total <strong>{total} points</strong></>}</div>
            </div>
            {errorText ? <p className="mx-auto mt-3 max-w-sm text-xs text-muted-foreground" role="status">{errorText}</p> : null}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {selected.slug ? <Button to={`/producers/${selected.slug}`}>View producer profile <ArrowRight className="rtl:rotate-180" /></Button> : null}
              <Button to="/pass" variant={selected.slug ? "outline" : undefined}>Open my pass</Button>
            </div>
          </div>
        ) : state === "verify" && selected ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary"><MapPin className="h-7 w-7 text-accent" /></div>
            <p className="eyebrow mt-6">{selected.demoQrPayload ? "Judge demo check-in" : "QR code recognised"}</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-primary">Check in at {selected.name}?</h1>
            <div className="card-surface mx-auto mt-8 max-w-md p-5 text-start">
              <p className="text-lg font-semibold text-primary">{selected.name}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4 text-accent" />{selected.location}</p>
              <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs font-bold text-success"><Clock3 className="h-4 w-4" />Eligible for +{selected.demoQrPayload ? 10 : config.points.checkInPoints} points</div>
              {selected.demoQrPayload ? <p className="mt-3 text-xs leading-5 text-muted-foreground">Judge demonstration only. Each signed-in account may claim these 10 points once.</p> : null}
            </div>
            <div className="mx-auto mt-7 grid max-w-md gap-3 sm:grid-cols-2">
              <Button size="lg" onClick={confirm}><Check /> {selected.demoQrPayload ? "Record Scan" : "Confirm check-in"}</Button>
              <Button size="lg" variant="outline" onClick={reset}>Cancel</Button>
            </div>
          </div>
        ) : state === "failure" ? (
          <div className="text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-accent2/15 text-accent2"><AlertCircle className="h-10 w-10" /></div>
            <h1 className="mt-7 text-4xl font-semibold tracking-[-0.04em] text-primary">{reason === "duplicate" ? "Already checked in" : reason === "demoClaimed" ? "Demo points already claimed" : reason === "auth" ? "Sign in to save your check-in" : reason === "error" ? "Check-in could not be recorded" : "QR code not recognised"}</h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted-foreground">
              {reason === "duplicate"
                ? `You already checked in here in the last ${config.points.windowDays} days. You can visit again after that.`
                : reason === "demoClaimed"
                  ? "This account has already used its one-time judge demo. No additional points were added."
                  : reason === "auth"
                  ? "Sign in from your Profile before confirming a check-in. No points have been awarded."
                  : reason === "error" ? errorText : "This code is not a Liwa Pass producer code. Try another code."}
            </p>
            {reason === "auth" ? <Button size="lg" className="mt-8" to="/profile">Open Profile <ArrowRight className="rtl:rotate-180" /></Button> : <Button size="lg" className="mt-8" onClick={reset}>Try another code <ArrowRight className="rtl:rotate-180" /></Button>}
          </div>
        ) : (
          <>
            <div className="text-center">
              {copy["badge"] ? <Badge><Sparkles className="h-3 w-3" /> {copy["badge"]}</Badge> : null}
              <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-[-0.04em] text-primary sm:text-5xl">{copy["title"]}</h1>
              <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-muted-foreground">{copy["text"]}</p>
            </div>

            <div className="mt-9 overflow-hidden rounded-[var(--radius-hero)] border border-border bg-primary p-3 shadow-[var(--shadow-modal)]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[calc(var(--radius-hero)-0.5rem)] bg-[#101a14] sm:aspect-[5/4]">
                {state === "camera" || state === "requesting" ? (
                  <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#3c5947_0%,#101a14_65%)] px-8 text-center text-white">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-accent/60 bg-accent/15 text-accent"><QrCode className="h-10 w-10" strokeWidth={1.4} /></div>
                    <p className="mt-6 max-w-xs text-sm leading-6 text-white/75">Allow camera access to scan a producer's code.</p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-8 rounded-[1.25rem] border border-white/45 sm:inset-16">
                  {["-left-px -top-px border-l-2 border-t-2", "-right-px -top-px border-r-2 border-t-2", "-bottom-px -left-px border-b-2 border-l-2", "-bottom-px -right-px border-b-2 border-r-2"].map((c) => (
                    <span key={c} className={`absolute h-8 w-8 border-accent ${c}`} />
                  ))}
                  {state === "camera" ? <span className="absolute inset-x-4 top-1/2 h-px animate-pulse bg-accent shadow-[0_0_14px_var(--accent)]" /> : null}
                </div>
                {state === "requesting" ? <div className="absolute inset-x-0 bottom-6 text-center text-xs font-bold text-white">Requesting camera access…</div> : null}
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <Button size="lg" onClick={startCamera} disabled={demoStarting || state === "requesting" || state === "camera"}>
                <Camera /> {state === "camera" ? "Camera ready" : "Enable camera"}
              </Button>
              <Button size="lg" variant="outline" onClick={() => { void startJudgeDemo(); }} disabled={demoStarting || state === "requesting" || state === "camera"}>
                <Sparkles /> {demoStarting ? "Preparing judge demo…" : "Try Judge Demo · +10 Liwa Points"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">Skip the camera and open the demonstration check-in. One claim per account.</p>
            </div>

            {state === "unavailable" ? (
              <div role="alert" className="mt-5 flex items-start gap-3 rounded-2xl border border-accent/40 bg-highlight px-4 py-4 text-sm leading-6 text-highlight-foreground">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent2" />
                <div>
                  <p className="font-semibold">Camera unavailable</p>
                  <p className="mt-1">Permission was denied, or this page isn't served over HTTPS (browsers only allow the camera on secure pages).</p>
                </div>
              </div>
            ) : null}

            {copy["note"] ? (
              <div className="mt-8 flex items-start gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-xs leading-5 text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <p>{copy["note"]}</p>
              </div>
            ) : null}
          </>
        )}
      </section>
      <span className="sr-only" aria-live="polite">{state === "success" ? `Checked in. Total ${total} points` : ""}</span>
      <Link to="/check-ins" className="sr-only">Check-in history</Link>
    </Page>
  );
}
