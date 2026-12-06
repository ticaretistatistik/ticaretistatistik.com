"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, Loader2, RefreshCw, Search, UserPlus, XCircle } from "lucide-react";
import { doorAdmit, doorManual, doorRefresh, doorScan, doorWalkIn, type DoorResponse } from "@/app/(site)/yoklama/[token]/actions";
import type { DoorEntry, DoorResult } from "@/lib/event-door";
import { cn } from "@/lib/utils";

// Tarayıcının yerleşik QR okuyucusu (Android Chrome, Safari 17+ değil); yoksa jsQR kullanılır
interface NativeDetector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: { new (options: { formats: string[] }): NativeDetector; getSupportedFormats(): Promise<string[]> };
  }
}

const SCAN_EVERY_MS = 220;
const SAME_CODE_COOLDOWN_MS = 3000;
const timeFormat = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });

type Tone = "ok" | "warn" | "bad";

function describe(result: DoorResult): { tone: Tone; title: string; text: string } | null {
  switch (result.kind) {
    case "ok":
      return { tone: "ok", title: result.name, text: "Giriş yapıldı" };
    case "added":
      return { tone: "ok", title: result.name, text: "Kapıda eklendi, giriş yapıldı" };
    case "already":
      return { tone: "warn", title: result.name, text: `Zaten giriş yapmış · ${timeFormat.format(new Date(result.at))}` };
    case "waitlisted":
      return { tone: "warn", title: result.name, text: "Yedek listede. Yer varsa içeri alabilirsin." };
    case "member-unregistered":
      return { tone: "warn", title: result.name, text: "Topluluk üyesi ama bu etkinliğe kayıtlı değil." };
    case "cancelled":
      return { tone: "bad", title: result.name, text: "Kaydı iptal edilmiş." };
    case "other-event":
      return { tone: "bad", title: "Başka etkinlik", text: "Bu giriş kartı başka bir etkinliğe ait." };
    case "not-found":
      return { tone: "bad", title: "Kart tanınmadı", text: "Geçerli bir giriş kartı ya da üyelik kartı değil." };
    case "error":
      return { tone: "bad", title: "İşlem yapılamadı", text: result.message };
    case "idle":
      return null;
  }
}

const TONE_BOX: Record<Tone, string> = {
  ok: "border-emerald-600/40 bg-emerald-500/15 text-emerald-900 dark:text-emerald-100",
  warn: "border-amber-500/50 bg-amber-500/15 text-amber-900 dark:text-amber-100",
  bad: "border-rose-500/40 bg-rose-500/15 text-rose-900 dark:text-rose-100",
};
const VIBRATE: Record<Tone, number[]> = { ok: [70], warn: [60, 60, 60], bad: [220] };

const pill =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

/** Kapıda yoklama: kamerayla QR okutma, sonuç şeridi, elle arama ve kapıda ekleme. */
export function DoorScanner({ token, capacity, initialEntries }: { token: string; capacity: number | null; initialEntries: DoorEntry[] }) {
  const [entries, setEntries] = useState(initialEntries);
  const [result, setResult] = useState<DoorResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState<"off" | "starting" | "on" | "denied" | "unsupported">("off");
  const [query, setQuery] = useState("");
  const [walkInName, setWalkInName] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busyRef = useRef(false);
  const lastRef = useRef<{ text: string; at: number } | null>(null);

  async function run(request: Promise<DoorResponse>) {
    busyRef.current = true;
    setBusy(true);
    try {
      const response = await request;
      if (response.result.kind !== "idle") {
        setResult(response.result);
        const info = describe(response.result);
        if (info) navigator.vibrate?.(VIBRATE[info.tone]);
      }
      if (response.entries) setEntries(response.entries);
    } catch {
      setResult({ kind: "error", message: "Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene." });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function stopCamera() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCamera((state) => (state === "on" || state === "starting" ? "off" : state));
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera("unsupported");
      return;
    }
    setCamera("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setCamera("on");

      let detector: NativeDetector | null = null;
      if (window.BarcodeDetector) {
        try {
          const formats = await window.BarcodeDetector.getSupportedFormats();
          if (formats.includes("qr_code")) detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        } catch {
          detector = null;
        }
      }
      const jsQR = detector ? null : (await import("jsqr")).default;
      canvasRef.current ??= document.createElement("canvas");

      const tick = async () => {
        if (!streamRef.current) return;
        if (!busyRef.current && video.readyState >= 2 && video.videoWidth) {
          let text: string | null = null;
          try {
            if (detector) {
              text = (await detector.detect(video))[0]?.rawValue ?? null;
            } else if (jsQR) {
              const canvas = canvasRef.current!;
              const scale = Math.min(1, 720 / video.videoWidth);
              canvas.width = Math.round(video.videoWidth * scale);
              canvas.height = Math.round(video.videoHeight * scale);
              const context = canvas.getContext("2d", { willReadFrequently: true });
              if (context) {
                context.drawImage(video, 0, 0, canvas.width, canvas.height);
                const image = context.getImageData(0, 0, canvas.width, canvas.height);
                text = jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
              }
            }
          } catch {
            text = null;
          }
          const last = lastRef.current;
          if (text && !(last && last.text === text && Date.now() - last.at < SAME_CODE_COOLDOWN_MS)) {
            lastRef.current = { text, at: Date.now() };
            await run(doorScan(token, text));
          }
        }
        timerRef.current = setTimeout(tick, SCAN_EVERY_MS);
      };
      tick();
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCamera(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "unsupported");
    }
  }

  useEffect(() => stopCamera, []);

  // Başka bir cihazdaki gönüllünün işaretledikleri de görünsün
  useEffect(() => {
    const interval = setInterval(() => {
      if (!busyRef.current && document.visibilityState === "visible") run(doorRefresh(token));
    }, 30_000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const checkedIn = entries.filter((entry) => entry.checkedInAt).length;
  const registered = entries.filter((entry) => entry.status === "registered").length;
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("tr");
    if (!needle) return [];
    return entries.filter((entry) => entry.name.toLocaleLowerCase("tr").includes(needle)).slice(0, 30);
  }, [entries, query]);

  const info = result ? describe(result) : null;

  function submitWalkIn(event: FormEvent) {
    event.preventDefault();
    if (walkInName.trim().length < 2) return;
    run(doorWalkIn(token, { name: walkInName })).then(() => setWalkInName(""));
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Giriş yapan</p>
          <p className="font-serif text-3xl leading-none text-foreground">
            {checkedIn}
            <span className="text-lg text-muted-foreground"> / {capacity ? Math.max(capacity, registered) : registered}</span>
          </p>
        </div>
        <button type="button" onClick={() => run(doorRefresh(token))} disabled={busy} className={cn(pill, "border border-border bg-background text-foreground hover:bg-muted")}>
          <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
          Yenile
        </button>
      </div>

      {/* Kamera */}
      <div className="overflow-hidden rounded-3xl border border-border bg-black">
        <div className="relative aspect-square w-full sm:aspect-video">
          <video ref={videoRef} playsInline muted className={cn("h-full w-full object-cover", camera !== "on" && "hidden")} />
          {camera === "on" && <div aria-hidden="true" className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />}
          {camera !== "on" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white">
              {camera === "denied" ? (
                <p className="max-w-xs text-sm">Kamera izni verilmedi. Tarayıcı ayarlarından bu siteye kamera izni ver ya da aşağıdan isimle ara.</p>
              ) : camera === "unsupported" ? (
                <p className="max-w-xs text-sm">Bu tarayıcıda kamera açılamadı. Güncel Chrome ya da Safari dene, ya da aşağıdan isimle ara.</p>
              ) : (
                <p className="max-w-xs text-sm text-white/80">Giriş kartındaki ya da üyelik kartındaki QR kodu okutmak için kamerayı aç.</p>
              )}
              <button type="button" onClick={startCamera} disabled={camera === "starting"} className={cn(pill, "h-12 bg-white px-6 text-black hover:bg-white/90")}>
                {camera === "starting" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                Kamerayı aç
              </button>
            </div>
          )}
        </div>
        {camera === "on" && (
          <div className="flex justify-end bg-black px-3 py-2">
            <button type="button" onClick={stopCamera} className={cn(pill, "h-8 text-white/80 hover:text-white")}>
              <CameraOff className="h-4 w-4" />
              Kamerayı kapat
            </button>
          </div>
        )}
      </div>

      {/* Sonuç */}
      <div aria-live="assertive" className="min-h-[5.5rem]">
        {info && result && (
          <div className={cn("rounded-2xl border-2 px-5 py-4", TONE_BOX[info.tone])}>
            <div className="flex items-start gap-3">
              {info.tone === "ok" ? <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0" /> : info.tone === "warn" ? <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0" /> : <XCircle className="mt-0.5 h-7 w-7 shrink-0" />}
              <div className="min-w-0 flex-1">
                <p className="text-xl font-bold leading-tight">{info.title}</p>
                <p className="mt-0.5 text-sm font-medium">{info.text}</p>
              </div>
            </div>
            {result.kind === "waitlisted" && (
              <button type="button" disabled={busy} onClick={() => run(doorAdmit(token, result.id))} className={cn(pill, "mt-3 bg-amber-600 text-white hover:bg-amber-700")}>
                İçeri al
              </button>
            )}
            {result.kind === "member-unregistered" && (
              <button type="button" disabled={busy} onClick={() => run(doorWalkIn(token, { memberCode: result.memberCode }))} className={cn(pill, "mt-3 bg-amber-600 text-white hover:bg-amber-700")}>
                <UserPlus className="h-4 w-4" />
                Kapıda ekle
              </button>
            )}
          </div>
        )}
      </div>

      {/* Elle arama */}
      <section className="rounded-2xl border border-border bg-card p-4">
        <label htmlFor="door-search" className="text-sm font-semibold text-foreground">
          İsimle bul
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="door-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ad ya da soyad yaz"
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
          />
        </div>
        {query.trim() && (
          <ul className="mt-3 divide-y divide-border">
            {filtered.length ? (
              filtered.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">{entry.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {entry.checkedInAt ? `Girdi · ${timeFormat.format(new Date(entry.checkedInAt))}` : entry.status === "waitlisted" ? "Yedek listede" : entry.walkIn ? "Kapıda eklendi" : "Kayıtlı"}
                    </span>
                  </span>
                  {!entry.checkedInAt &&
                    (entry.status === "waitlisted" ? (
                      <button type="button" disabled={busy} onClick={() => run(doorAdmit(token, entry.id))} className={cn(pill, "bg-amber-600 text-white hover:bg-amber-700")}>
                        İçeri al
                      </button>
                    ) : (
                      <button type="button" disabled={busy} onClick={() => run(doorManual(token, entry.id))} className={cn(pill, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid")}>
                        Giriş
                      </button>
                    ))}
                  {entry.checkedInAt && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                </li>
              ))
            ) : (
              <li className="py-3 text-sm text-muted-foreground">Bu isimle kayıt yok. Kayıtsız geldiyse aşağıdan ekleyebilirsin.</li>
            )}
          </ul>
        )}
      </section>

      {/* Kapıda ekle */}
      <form onSubmit={submitWalkIn} className="rounded-2xl border border-border bg-card p-4">
        <label htmlFor="walk-in" className="text-sm font-semibold text-foreground">
          Kayıtsız geleni ekle
        </label>
        <p className="mt-0.5 text-xs text-muted-foreground">Kontenjana bakılmaz; kişi doğrudan &ldquo;giriş yaptı&rdquo; olarak eklenir.</p>
        <div className="mt-2 flex gap-2">
          <input
            id="walk-in"
            value={walkInName}
            onChange={(event) => setWalkInName(event.target.value)}
            maxLength={80}
            placeholder="Ad soyad"
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
          />
          <button type="submit" disabled={busy || walkInName.trim().length < 2} className={cn(pill, "h-11 bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid")}>
            <UserPlus className="h-4 w-4" />
            Ekle
          </button>
        </div>
      </form>
    </div>
  );
}
