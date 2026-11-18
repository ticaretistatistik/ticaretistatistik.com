"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { niceStep, type Description, type Histogram } from "@/lib/stats/descriptive";
import { formatNumber, formatPercent } from "@/lib/stats/format";
import { cn } from "@/lib/utils";

// Araç grafikleri: dağılım eğrisi (normal, t) ve histogram + kutu grafiği.
// Kapsayıcının gerçek genişliğinde çizilir (yazılar telefonda küçülmez). Tek seri olduğu için
// renk sitenin vurgu rengidir; eksenler ince ve düz. Üzerine gelince (ya da ok tuşlarıyla)
// değerler okunur; aynı değerler sayfadaki sonuçlarda da yazılıdır.

export interface Readout {
  label: string;
  value: string;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function Tooltip({ x, y, containerWidth, rows }: { x: number; y: number; containerWidth: number; rows: Readout[] }) {
  const flip = x > containerWidth - 190;
  return (
    <div
      className={cn("pointer-events-none absolute z-10 min-w-[10rem] rounded-xl border border-border bg-card/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm", flip && "-translate-x-full")}
      style={{ left: flip ? x - 12 : x + 12, top: Math.max(0, y - 12) }}
    >
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4 py-0.5">
          <span className="text-muted-foreground">{row.label}</span>
          <span className="font-semibold tabular-nums text-foreground">{row.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Kenara yakın etiket grafiğin dışına taşmasın: hizayı kenara göre seç. */
function edgeAnchor(px: number, width: number, room = 28): "start" | "middle" | "end" {
  return px < room ? "start" : px > width - room ? "end" : "middle";
}

/** Pikselde en az `gap` aralıkla görünecek işaretleri seçer (dar ekranda etiketler çakışmasın). */
function spaced<T extends { px: number }>(items: T[], gap: number) {
  const kept: T[] = [];
  for (const item of [...items].sort((a, b) => a.px - b.px)) if (!kept.length || item.px - kept[kept.length - 1].px >= gap) kept.push(item);
  return kept;
}

export interface DensityChartProps {
  pdf: (x: number) => number;
  domain: [number, number];
  /** Taralı bölgeler (olasılık ya da ret bölgesi). */
  regions: Array<[number, number]>;
  /** Dikey işaret çizgileri (ör. test istatistiği). */
  markers?: Array<{ x: number; label: string }>;
  ticks: Array<{ x: number; label: string; sub?: string }>;
  readout: (x: number) => Readout[];
  ariaLabel: string;
  height?: number;
}

export function DensityChart({ pdf, domain, regions, markers = [], ticks, readout, ariaLabel, height = 280 }: DensityChartProps) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const [lo, hi] = domain;
  const pad = { left: 12, right: 12, top: markers.length ? 40 : 14, bottom: 46 };
  const innerWidth = Math.max(1, width - pad.left - pad.right);
  const innerHeight = height - pad.top - pad.bottom;
  const baseline = pad.top + innerHeight;

  const samples = useMemo(() => {
    const count = 320;
    return Array.from({ length: count + 1 }, (_, index) => {
      const x = lo + ((hi - lo) * index) / count;
      return [x, pdf(x)] as const;
    });
  }, [pdf, lo, hi]);
  const yMax = Math.max(...samples.map(([, y]) => (Number.isFinite(y) ? y : 0))) * 1.06 || 1;
  const sx = (x: number) => pad.left + ((x - lo) / (hi - lo)) * innerWidth;
  const sy = (y: number) => baseline - (Math.min(y, yMax) / yMax) * innerHeight;

  const curve = samples.map(([x, y], index) => `${index ? "L" : "M"}${sx(x).toFixed(2)},${sy(y).toFixed(2)}`).join("");
  const areas = regions
    .map(([a, b]) => {
      const from = Math.max(lo, a);
      const to = Math.min(hi, b);
      if (!(to > from)) return null;
      const xs = [from, ...samples.filter(([x]) => x > from && x < to).map(([x]) => x), to];
      return { from, to, path: `M${sx(from)},${baseline}${xs.map((x) => `L${sx(x).toFixed(2)},${sy(pdf(x)).toFixed(2)}`).join("")}L${sx(to)},${baseline}Z` };
    })
    .filter((area): area is { from: number; to: number; path: string } => Boolean(area));

  const visibleTicks = spaced(
    ticks.filter((tick) => tick.x >= lo && tick.x <= hi).map((tick) => ({ ...tick, px: sx(tick.x) })),
    width < 480 ? 56 : 48,
  );
  // İşaret etiketleri yakınsa ikinci satıra
  const markerRows = [...markers]
    .filter((marker) => Number.isFinite(marker.x))
    .sort((a, b) => a.x - b.x)
    .reduce<Array<{ x: number; label: string; px: number; row: number }>>((placed, marker) => {
      const px = Math.min(hi, Math.max(lo, marker.x));
      const pixel = sx(px);
      const previous = placed[placed.length - 1];
      const row = previous && pixel - previous.px < 90 && previous.row === 0 ? 1 : 0;
      placed.push({ ...marker, px: pixel, row });
      return placed;
    }, []);

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = lo + ((event.clientX - rect.left - pad.left) / innerWidth) * (hi - lo);
    setHover(Math.min(hi, Math.max(lo, x)));
  };
  const keyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = (hi - lo) / 80;
    const current = hover ?? (lo + hi) / 2;
    const next =
      event.key === "ArrowRight" ? current + step : event.key === "ArrowLeft" ? current - step : event.key === "Home" ? lo : event.key === "End" ? hi : event.key === "Escape" ? null : undefined;
    if (next === undefined) return;
    event.preventDefault();
    setHover(next === null ? null : Math.min(hi, Math.max(lo, next)));
  };

  return (
    <div
      ref={ref}
      tabIndex={0}
      onKeyDown={keyboard}
      onBlur={() => setHover(null)}
      aria-label={`${ariaLabel}. Değerleri okumak için sol ve sağ ok tuşlarını kullan.`}
      role="group"
      className={cn("relative w-full rounded-xl", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent")}
      style={{ height }}
    >
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} onPointerMove={move} onPointerLeave={() => setHover(null)} className="block touch-pan-y select-none">
          {areas.map((area) => (
            <g key={`${area.from}-${area.to}`}>
              <path d={area.path} className="fill-brand-accent/20" />
              {[area.from, area.to]
                .filter((edge) => edge > lo && edge < hi)
                .map((edge) => (
                  <line key={edge} x1={sx(edge)} x2={sx(edge)} y1={baseline} y2={sy(pdf(edge))} className="stroke-brand-accent" strokeWidth={1.5} />
                ))}
            </g>
          ))}
          <path d={curve} fill="none" className="stroke-brand-accent" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <line x1={pad.left} x2={width - pad.right} y1={baseline} y2={baseline} className="stroke-border" strokeWidth={1} />
          {visibleTicks.map((tick) => (
            <g key={tick.x}>
              <line x1={tick.px} x2={tick.px} y1={baseline} y2={baseline + 5} className="stroke-border" strokeWidth={1} />
              <text x={tick.px} y={baseline + 19} textAnchor={edgeAnchor(tick.px, width)} className="fill-foreground/75 font-mono text-[11px] tabular-nums">
                {tick.label}
              </text>
              {tick.sub && (
                <text x={tick.px} y={baseline + 34} textAnchor={edgeAnchor(tick.px, width)} className="fill-muted-foreground font-mono text-[10px] tabular-nums">
                  {tick.sub}
                </text>
              )}
            </g>
          ))}
          {markerRows.map((marker) => {
            const labelY = 14 + marker.row * 14;
            const anchor = edgeAnchor(marker.px, width, 50);
            return (
              <g key={`${marker.label}-${marker.x}`}>
                <line x1={marker.px} x2={marker.px} y1={baseline} y2={labelY + 6} className="stroke-foreground" strokeWidth={1.5} />
                <text x={marker.px} y={labelY} textAnchor={anchor} className="fill-foreground text-[11px] font-semibold">
                  {marker.label}
                </text>
              </g>
            );
          })}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={sx(hover)} x2={sx(hover)} y1={pad.top - 4} y2={baseline} className="stroke-foreground/30" strokeWidth={1} />
              <circle cx={sx(hover)} cy={sy(pdf(hover))} r={4.5} className="fill-brand-accent stroke-card" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}
      {hover !== null && width > 0 && <Tooltip x={sx(hover)} y={sy(pdf(hover))} containerWidth={width} rows={readout(hover)} />}
    </div>
  );
}

function formatBin(from: number, to: number, discrete: boolean) {
  if (discrete) {
    const first = Math.round(from + 0.5);
    const last = Math.round(to - 0.5);
    return first === last ? formatNumber(first) : `${formatNumber(first)} – ${formatNumber(last)}`;
  }
  return `${formatNumber(from)} – ${formatNumber(to)}`;
}

type Active = { kind: "bin"; index: number } | { kind: "box" } | { kind: "outlier"; value: number } | null;

/** Histogram ve altında aynı eksende kutu grafiği (Tukey: bıyıklar 1,5 IQR içindeki uç değerler). */
export function HistogramChart({ histogram, description, ariaLabel }: { histogram: Histogram; description: Description; ariaLabel: string }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<Active>(null);
  const { bins, discrete } = histogram;
  const height = 320;
  const pad = { left: 40, right: 14, top: 22, bottom: 38 };
  const histHeight = 190;
  const boxCenter = pad.top + histHeight + 36;
  const baseline = pad.top + histHeight;
  const axisY = height - pad.bottom;
  const lo = bins[0].from;
  const hi = bins[bins.length - 1].to;
  const innerWidth = Math.max(1, width - pad.left - pad.right);
  const sx = (x: number) => pad.left + ((x - lo) / (hi - lo)) * innerWidth;
  const maxCount = Math.max(...bins.map((bin) => bin.count));
  const yStep = Math.max(1, Math.round(niceStep(maxCount / 4, "nearest")));
  const yTop = Math.ceil(maxCount / yStep) * yStep || 1;
  const sy = (count: number) => baseline - (count / yTop) * histHeight;
  const yTicks = Array.from({ length: Math.floor(yTop / yStep) + 1 }, (_, index) => index * yStep);

  const xTickValues = (() => {
    if (discrete && bins.length <= 15 && bins.every((bin) => bin.to - bin.from === 1)) return bins.map((bin) => bin.from + 0.5);
    const step = niceStep((hi - lo) / 6, "nearest");
    const start = Math.ceil(lo / step) * step;
    const values: number[] = [];
    for (let value = start; value <= hi + 1e-9; value += step) values.push(Number(value.toPrecision(12)));
    return values;
  })();
  const xTicks = spaced(
    xTickValues.map((value) => ({ value, px: sx(value) })),
    width < 480 ? 46 : 40,
  );

  const barPath = (x0: number, x1: number, y: number) => {
    const w = x1 - x0;
    const h = baseline - y;
    if (w <= 0 || h <= 0) return "";
    const r = Math.min(4, w / 2, h);
    return `M${x0},${baseline}V${y + r}Q${x0},${y} ${x0 + r},${y}H${x1 - r}Q${x1},${y} ${x1},${y + r}V${baseline}Z`;
  };

  const tooltip = (() => {
    if (!active || !width) return null;
    if (active.kind === "bin") {
      const bin = bins[active.index];
      return {
        x: sx((bin.from + bin.to) / 2),
        y: sy(bin.count),
        rows: [
          { label: "Aralık", value: formatBin(bin.from, bin.to, discrete) },
          { label: "Frekans", value: String(bin.count) },
          { label: "Oran", value: formatPercent(bin.count / description.n, 1) },
        ],
      };
    }
    if (active.kind === "box")
      return {
        x: sx(description.q3),
        y: boxCenter - 60,
        rows: [
          { label: "En küçük", value: formatNumber(description.min) },
          { label: "Q1", value: formatNumber(description.q1) },
          { label: "Medyan", value: formatNumber(description.median) },
          { label: "Q3", value: formatNumber(description.q3) },
          { label: "En büyük", value: formatNumber(description.max) },
          { label: "Ortalama", value: formatNumber(description.mean) },
        ],
      };
    return { x: sx(active.value), y: boxCenter - 40, rows: [{ label: "Aykırı değer", value: formatNumber(active.value) }] };
  })();

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block select-none" onPointerLeave={() => setActive(null)}>
          {yTicks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={width - pad.right} y1={sy(tick)} y2={sy(tick)} className={tick === 0 ? "stroke-border" : "stroke-border/60"} strokeWidth={1} />
              <text x={pad.left - 8} y={sy(tick) + 4} textAnchor="end" className="fill-muted-foreground font-mono text-[11px] tabular-nums">
                {tick}
              </text>
            </g>
          ))}
          {bins.map((bin, index) => {
            const x0 = sx(bin.from) + 1;
            const x1 = sx(bin.to) - 1;
            const isActive = active?.kind === "bin" && active.index === index;
            return (
              <g key={bin.from}>
                <path d={barPath(x0, x1, sy(bin.count))} className={cn("transition-colors", isActive ? "fill-brand-accent" : "fill-brand-accent/70")} />
                {/* İsabet alanı: sütunun tamamı (boş aralıklar dahil) */}
                <rect
                  x={x0 - 1}
                  y={pad.top}
                  width={Math.max(2, x1 - x0 + 2)}
                  height={histHeight}
                  fill="transparent"
                  tabIndex={0}
                  role="img"
                  aria-label={`${formatBin(bin.from, bin.to, discrete)} aralığı: ${bin.count} değer`}
                  onPointerEnter={() => setActive({ kind: "bin", index })}
                  onFocus={() => setActive({ kind: "bin", index })}
                  onBlur={() => setActive(null)}
                  className="cursor-default outline-none"
                />
              </g>
            );
          })}
          {/* Ortalama çizgisi */}
          <line x1={sx(description.mean)} x2={sx(description.mean)} y1={pad.top - 6} y2={baseline} className="stroke-foreground" strokeWidth={1.5} pointerEvents="none" />
          <text x={sx(description.mean)} y={pad.top - 10} textAnchor={edgeAnchor(sx(description.mean), width, 50)} className="fill-foreground text-[11px] font-semibold" pointerEvents="none">
            x̄ = {formatNumber(description.mean)}
          </text>

          {/* Kutu grafiği */}
          <g
            tabIndex={0}
            role="img"
            aria-label={`Kutu grafiği: Q1 ${formatNumber(description.q1)}, medyan ${formatNumber(description.median)}, Q3 ${formatNumber(description.q3)}`}
            onPointerEnter={() => setActive({ kind: "box" })}
            onFocus={() => setActive({ kind: "box" })}
            onBlur={() => setActive(null)}
            className="outline-none"
          >
            <rect x={sx(description.whiskers[0])} y={boxCenter - 18} width={Math.max(1, sx(description.whiskers[1]) - sx(description.whiskers[0]))} height={36} fill="transparent" />
            <line x1={sx(description.whiskers[0])} x2={sx(description.q1)} y1={boxCenter} y2={boxCenter} className="stroke-brand-accent" strokeWidth={1.5} />
            <line x1={sx(description.q3)} x2={sx(description.whiskers[1])} y1={boxCenter} y2={boxCenter} className="stroke-brand-accent" strokeWidth={1.5} />
            {description.whiskers.map((value) => (
              <line key={value} x1={sx(value)} x2={sx(value)} y1={boxCenter - 7} y2={boxCenter + 7} className="stroke-brand-accent" strokeWidth={1.5} />
            ))}
            <rect
              x={sx(description.q1)}
              y={boxCenter - 12}
              width={Math.max(2, sx(description.q3) - sx(description.q1))}
              height={24}
              rx={4}
              className={cn("stroke-brand-accent", active?.kind === "box" ? "fill-brand-accent/30" : "fill-brand-accent/15")}
              strokeWidth={1.5}
            />
            <line x1={sx(description.median)} x2={sx(description.median)} y1={boxCenter - 12} y2={boxCenter + 12} className="stroke-foreground" strokeWidth={2} />
            <path
              d={`M${sx(description.mean)},${boxCenter - 5}l5,5l-5,5l-5,-5Z`}
              className="fill-foreground stroke-card"
              strokeWidth={1.5}
            />
          </g>
          {description.outliers.map((value, index) => (
            <g key={`${value}-${index}`}>
              <circle cx={sx(value)} cy={boxCenter} r={4} className="fill-brand-accent stroke-card" strokeWidth={2} />
              <circle
                cx={sx(value)}
                cy={boxCenter}
                r={12}
                fill="transparent"
                tabIndex={0}
                role="img"
                aria-label={`Aykırı değer: ${formatNumber(value)}`}
                onPointerEnter={() => setActive({ kind: "outlier", value })}
                onFocus={() => setActive({ kind: "outlier", value })}
                onBlur={() => setActive(null)}
                className="outline-none"
              />
            </g>
          ))}

          <line x1={pad.left} x2={width - pad.right} y1={axisY} y2={axisY} className="stroke-border" strokeWidth={1} />
          {xTicks.map((tick) => (
            <g key={tick.value}>
              <line x1={tick.px} x2={tick.px} y1={axisY} y2={axisY + 5} className="stroke-border" strokeWidth={1} />
              <text x={tick.px} y={axisY + 19} textAnchor={edgeAnchor(tick.px, width, 20)} className="fill-foreground/75 font-mono text-[11px] tabular-nums">
                {formatNumber(tick.value)}
              </text>
            </g>
          ))}
        </svg>
      )}
      {tooltip && <Tooltip x={tooltip.x} y={tooltip.y} containerWidth={width} rows={tooltip.rows} />}
    </div>
  );
}

export { formatBin };
