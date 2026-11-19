"use client";

import { useEffect } from "react";
import { ArrowLeft, Loader2, Mail, RotateCcw } from "lucide-react";
import { CopyButton } from "@/components/brand/copy-button";
import { cn } from "@/lib/utils";
import { useRetry, type BoundaryError } from "./use-retry";

const CONTACT = "ticaretstat@gmail.com";

// Grafik noktaları: yükselen eğilim; dördüncü noktanın beklenen yeri boş kalır, kendisi aşağıda (aykırı değer)
const TREND: [number, number][] = [
  [44, 112],
  [84, 96],
  [124, 76],
  [164, 58],
  [204, 34],
];
const OUTLIER: [number, number] = [164, 116];

// Eğilim çizgisi 0,15 sn'de başlayıp 0,9 sn'de sabit hızla çizilir (globals.css → .outlier-trend);
// her nokta çizgi ona vardığında belirir.
const DRAW_START = 0.15;
const DRAW_DURATION = 0.9;
const segments = TREND.slice(1).map(([x, y], index) => Math.hypot(x - TREND[index][0], y - TREND[index][1]));
const total = segments.reduce((sum, length) => sum + length, 0);
const NODE_DELAYS = TREND.map((_, index) => `${(DRAW_START + (segments.slice(0, index).reduce((sum, length) => sum + length, 0) / total) * DRAW_DURATION).toFixed(3)}s`);

/** Saçılım grafiği: eğilim çizgisi çizilir, bir nokta çizgiden kopup aşağı düşer. */
function OutlierChart() {
  return (
    <svg viewBox="0 0 240 140" aria-hidden="true" className="h-auto w-full max-w-[17rem] overflow-visible">
      {[44, 72, 100].map((y) => (
        <line key={y} x1="28" x2="228" y1={y} y2={y} className="stroke-border" strokeWidth="1" strokeDasharray="3 5" />
      ))}
      <path d="M28 14 V128 H228" fill="none" className="stroke-border" strokeWidth="1.5" strokeLinecap="round" />
      <polyline
        points={TREND.map(([x, y]) => `${x},${y}`).join(" ")}
        pathLength={1}
        fill="none"
        className="outlier-trend stroke-brand-ink"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {TREND.map(([x, y], index) =>
        index === 3 ? (
          // Beklenen yer: kesik çizgili boş halka
          <circle
            key={x}
            cx={x}
            cy={y}
            r="6"
            className="outlier-node fill-background stroke-muted-foreground"
            style={{ animationDelay: NODE_DELAYS[index] }}
            strokeWidth="1.5"
            strokeDasharray="2.5 2.5"
          />
        ) : (
          <g key={x} className="outlier-node" style={{ animationDelay: NODE_DELAYS[index] }}>
            <circle cx={x} cy={y} r="6" className="fill-brand-ink" />
            <circle cx={x} cy={y} r="2.6" className="fill-background" />
          </g>
        ),
      )}
      {/* Artık (residual): beklenen değerle gözlenen arasındaki fark */}
      <line
        x1={OUTLIER[0]}
        x2={OUTLIER[0]}
        y1={TREND[3][1] + 8}
        y2={OUTLIER[1] - 9}
        className="outlier-residual stroke-amber-500"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <g className="outlier-point">
        <circle cx={OUTLIER[0]} cy={OUTLIER[1]} r="6" className="outlier-pulse fill-none stroke-amber-500" strokeWidth="1.5" />
        <circle cx={OUTLIER[0]} cy={OUTLIER[1]} r="6.5" className="fill-amber-500" />
        <circle cx={OUTLIER[0]} cy={OUTLIER[1]} r="2.6" className="fill-background" />
      </g>
      <text x={OUTLIER[0] - 14} y={OUTLIER[1] + 3} textAnchor="end" className="outlier-residual fill-amber-600 font-mono text-[9px] dark:fill-amber-400">
        aykırı değer
      </text>
    </svg>
  );
}

const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-navy px-7 text-sm font-semibold text-white transition-colors hover:bg-brand-mid disabled:opacity-70 dark:bg-white dark:text-brand-navy dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const secondaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Hata sınırlarında kullanılır: "Tekrar dene" sunucudaki veriyi yeniden ister. */
export function SiteError({ error, reset, standalone = false }: { error: BoundaryError; reset: () => void; standalone?: boolean }) {
  const { retry, pending } = useRetry(error, reset);
  return <SiteErrorView digest={error.digest} onRetry={retry} pending={pending} standalone={standalone} />;
}

/**
 * Sitenin hata sayfasının görünümü. `standalone`: menü ve alt bilgi olmadan tek başına
 * gösterilir (site iskeleti ya da kök layout hata verdiğinde). Yönlendirici kullanmaz;
 * kök hata sayfası da (app/global-error.tsx) bunu doğrudan çizer.
 */
export function SiteErrorView({
  digest,
  onRetry,
  pending = false,
  standalone = false,
}: {
  digest?: string;
  onRetry: () => void;
  pending?: boolean;
  standalone?: boolean;
}) {
  useEffect(() => {
    document.title = "Bir hata oluştu · İstatistik Topluluğu";
  }, []);

  const subject = encodeURIComponent(`Sitede hata${digest ? ` (${digest})` : ""}`);

  return (
    <div className={cn("relative flex flex-col overflow-hidden", standalone ? "min-h-screen" : "flex-1")}>
      {standalone && (
        <header className="relative z-10 flex h-16 items-center px-5 md:px-8">
          <a href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
            <img src="/img/icon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            <span className="text-sm font-semibold text-foreground">İstatistik Topluluğu</span>
          </a>
        </header>
      )}

      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/10 blur-[110px] md:h-96 md:w-96" />

      <section className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-16 text-center md:py-24">
        <OutlierChart />

        <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Beklenmeyen hata</p>
        <h1 className="mt-3 font-serif text-4xl font-normal tracking-tight text-brand-ink md:text-5xl">Bir aykırı değer yakaladık</h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
          Bu sayfayı hazırlarken beklenmedik bir sorun oluştu. Çoğu zaman tekrar denemek yeterli olur.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={onRetry} disabled={pending} className={primaryButton}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            Tekrar dene
          </button>
          <a href="/" className={secondaryButton}>
            <ArrowLeft className="h-4 w-4" />
            Ana sayfaya dön
          </a>
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 text-xs text-muted-foreground">
          {digest && (
            <p className="flex items-center gap-2">
              Hata kodu
              <CopyButton value={digest} className="rounded-md bg-muted px-2 py-1 text-foreground" />
            </p>
          )}
          <p>
            Sorun sürerse{" "}
            <a href={`mailto:${CONTACT}?subject=${subject}`} className="font-medium text-foreground underline-offset-4 hover:underline">
              <Mail className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              bize yaz
            </a>
            {digest ? ", hata kodunu da ekle." : "."}
          </p>
        </div>
      </section>
    </div>
  );
}
