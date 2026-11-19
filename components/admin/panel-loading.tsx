"use client";

import { useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { panelSection } from "./panel-nav";
import { panelSettled } from "./panel-ready";

// Form ağırlıklı sayfalar (düzenleyiciler ve ayar ekranları) liste yerine form iskeleti gösterir
const FORM_PAGE = /^\/yonetim\/(bakim|bilet|belgeler)$|^\/yonetim\/(yazilar|projeler)\/[^/]+$/;

// Histogram çubuklarının dinlenme yükseklikleri: ortası yüksek, çan eğrisi gibi
const BARS = [0.45, 0.75, 1, 0.75, 0.45];

function Bone({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={cn("panel-bone block rounded-md", className)} style={style} />;
}

/** Küçük histogram: çubuklar sırayla yükselip alçalır. */
function Histogram() {
  return (
    <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
      {BARS.map((height, index) => (
        <span
          key={index}
          className="panel-histogram-bar w-[3px] rounded-full bg-brand-accent"
          style={{ height: `${height * 100}%`, animationDelay: `${index * 0.12}s` }}
        />
      ))}
    </span>
  );
}

function ListSkeleton() {
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2">
        {["w-16", "w-24", "w-28", "w-20"].map((width) => (
          <Bone key={width} className={cn("h-9 rounded-full", width)} />
        ))}
      </div>
      {/* Alt satırlar soldukça "liste devam ediyor" hissi verir */}
      <ul className="mt-6 space-y-3">
        {[1, 0.8, 0.6, 0.42, 0.26].map((opacity, index) => (
          <li key={index} style={{ opacity }} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 md:p-5">
            <Bone className="h-10 w-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bone className="h-4" style={{ width: `${[38, 52, 30, 45, 34][index]}%` }} />
              <Bone className="h-3" style={{ width: `${[64, 48, 70, 56, 60][index]}%` }} />
            </div>
            <Bone className="hidden h-7 w-20 shrink-0 rounded-full sm:block" />
          </li>
        ))}
      </ul>
    </>
  );
}

function FormSkeleton() {
  return (
    <div className="mt-8 space-y-6 rounded-2xl border border-border bg-card p-5 md:p-6">
      {["w-20", "w-28", "w-24"].map((width) => (
        <div key={width}>
          <Bone className={cn("h-3", width)} />
          <Bone className="mt-2.5 h-10 w-full rounded-xl" />
        </div>
      ))}
      <div>
        <Bone className="h-3 w-32" />
        <Bone className="mt-2.5 h-36 w-full rounded-xl" />
      </div>
      <Bone className="h-11 w-36 rounded-full" />
    </div>
  );
}

/**
 * Panel içi sayfa geçişlerinde içerik alanında görünen yükleme ekranı. Kenar menü yerinde
 * kalır; hangi bölümün yüklendiği menüdeki adıyla yazılır. Hızlı geçişlerde yanıp sönmesin
 * diye kısa bir gecikmeyle belirir (globals.css → .panel-loading).
 * `boot`: panel ilk kez açılırken (yenileme) gecikmesiz gösterilir; ekranda başka bir şey yoktur.
 */
export function PanelLoading({ boot = false }: { boot?: boolean }) {
  const pathname = usePathname();
  const section = panelSection(pathname);
  const Icon = section?.icon ?? LayoutDashboard;
  const label = section?.label ?? "Yönetim paneli";
  // Gecikmeli belirme yalnızca panel bir süredir açıkken (menüden geçişte); panel ilk açılırken
  // gecikmesiz görünür ve açılış ekranından geçerken göz kırpmaz (panel-ready.ts).
  // İlk çizimdeki değer saklanır: sonradan değişip ekranı yeniden soldurmasın.
  const [delayed] = useState(() => !boot && panelSettled());

  return (
    <div className={delayed ? "panel-loading" : undefined} aria-busy="true">
      {/* İçerik sütununun üstünde ilerleyen ince çizgi (masaüstünde kenar menünün sağından başlar) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden lg:left-64">
        <span className="panel-progress block h-full w-1/3 rounded-full bg-brand-accent" />
      </div>

      <div role="status" className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-brand-accent">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 leading-tight">
          {section && <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">{section.group}</p>}
          <p className="truncate text-sm font-semibold text-foreground">{label}</p>
        </div>
        <span className="ml-1 flex items-center gap-2.5 rounded-full border border-border bg-card px-3 py-1.5">
          <Histogram />
          <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">{boot ? "panel açılıyor" : "veriler getiriliyor"}</span>
        </span>
        <span className="sr-only">{boot ? "Yönetim paneli açılıyor" : `${label} yükleniyor`}</span>
      </div>

      <Bone className="mt-8 h-9 w-56 md:h-10 md:w-72" />
      <Bone className="mt-3 h-4 w-full max-w-md" />

      {FORM_PAGE.test(pathname) ? <FormSkeleton /> : <ListSkeleton />}
    </div>
  );
}

function PanelBrand() {
  return (
    <span className="flex items-center gap-3">
      <img src="/img/icon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-foreground">Yönetim paneli</span>
        <span className="block text-[11px] text-muted-foreground">İstatistik Topluluğu</span>
      </span>
    </span>
  );
}

// Menü iskeleti: grup başlıkları ve bağlantı sayıları gerçek menüye yakın
const NAV_SHAPE = [
  ["w-14", ["w-16", "w-20", "w-24", "w-16", "w-28"]],
  ["w-20", ["w-16", "w-24", "w-20", "w-32"]],
  ["w-16", ["w-16", "w-24", "w-24"]],
] as const;

/**
 * Panel ilk kez açılırken (sayfa yenilendiğinde) oturum ve menü bilgisi sunucudan gelene
 * kadar gösterilen ekran: panelin kendi iskeleti (kenar menü, mobil üst çubuk) ve içerik
 * alanında yükleme ekranı. Gerçek panel geldiğinde aynı yerlere oturur.
 */
export function PanelBoot() {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside aria-hidden="true" className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card/40 lg:flex">
        <div className="px-5 pb-4 pt-5">
          <PanelBrand />
        </div>
        <div className="flex-1 px-3 pb-4">
          {NAV_SHAPE.map(([title, items], group) => (
            <div key={group} className="mt-4 first:mt-1">
              <Bone className={cn("mx-3 mb-3 mt-1 h-2", title)} />
              <div className="space-y-0.5">
                {items.map((width, index) => (
                  <div key={index} className="flex h-9 items-center gap-3 px-3">
                    <Bone className="h-4 w-4 shrink-0 rounded" />
                    <Bone className={cn("h-3", width)} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-3 border-t border-border p-3">
          <div className="flex h-9 items-center gap-3 px-3">
            <Bone className="h-4 w-4 rounded" />
            <Bone className="h-3 w-20" />
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-2">
            <Bone className="h-9 w-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Bone className="h-3 w-24" />
              <Bone className="h-2.5 w-14" />
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header aria-hidden="true" className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:hidden">
          <Bone className="h-9 w-9 rounded-lg" />
          <img src="/img/icon.svg" alt="" width={28} height={28} className="h-7 w-7 rounded-md" />
          <span className="truncate text-sm font-semibold text-foreground">Yönetim paneli</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:py-10 lg:px-8">
          <PanelLoading boot />
        </main>
      </div>
    </div>
  );
}
