"use client";

import { useCallback, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { DensityChart } from "@/components/tools/charts";
import { Field, NumberField, Section, Segmented, Stat, fieldClass } from "@/components/tools/tool-parts";
import { describe, parseNumbers } from "@/lib/stats/descriptive";
import { normalCdf, normalPdf, normalSf, tCdf, tPdf, tSf } from "@/lib/stats/distributions";
import { formatNumber, formatP, formatPercent } from "@/lib/stats/format";
import { oneSampleTest, validateOneSample, type Alternative, type TestMethod } from "@/lib/stats/hypothesis";
import { cn } from "@/lib/utils";

const ALPHAS = [0.1, 0.05, 0.01, 0.001];
const SAMPLE_DATA = "102 98 110 105 95 108 101 99 112 104 97 106 103 100 109 96";

const ALTERNATIVES: { value: Alternative; label: string }[] = [
  { value: "two-sided", label: "μ ≠ μ₀" },
  { value: "less", label: "μ < μ₀" },
  { value: "greater", label: "μ > μ₀" },
];

function effectLabel(d: number) {
  const size = Math.abs(d);
  if (size < 0.2) return "çok küçük";
  if (size < 0.5) return "küçük";
  if (size < 0.8) return "orta";
  return "büyük";
}

export function MeanTestTool() {
  const [source, setSource] = useState<"summary" | "raw">("summary");
  const [method, setMethod] = useState<TestMethod>("t");
  const [mean, setMean] = useState(103.2);
  const [sd, setSd] = useState(5.1);
  const [n, setN] = useState(16);
  const [sigma, setSigma] = useState(15);
  const [raw, setRaw] = useState(SAMPLE_DATA);
  const [mu0, setMu0] = useState(100);
  const [alternative, setAlternative] = useState<Alternative>("two-sided");
  const [alpha, setAlpha] = useState(0.05);

  const parsed = useMemo(() => (source === "raw" ? parseNumbers(raw) : null), [source, raw]);
  const rawSummary = useMemo(() => (parsed ? describe(parsed.values, true) : null), [parsed]);

  const input = useMemo(() => {
    const summary = source === "raw" ? { mean: rawSummary?.mean ?? NaN, sd: rawSummary?.sd ?? NaN, n: rawSummary?.n ?? 0 } : { mean, sd, n };
    return { mean: summary.mean, sd: method === "z" ? sigma : summary.sd, n: summary.n, mu0, alpha, alternative, method };
  }, [source, rawSummary, mean, sd, n, method, sigma, mu0, alpha, alternative]);

  const problem = validateOneSample(input);
  const result = problem ? null : oneSampleTest(input);
  const symbol = method === "z" ? "z" : "t";
  const df = result?.df ?? null;

  // Sıfır hipotezi altındaki dağılım (z ya da t) ve ret bölgeleri
  const pdf = useCallback((x: number) => (df === null ? normalPdf(x) : tPdf(x, df)), [df]);
  const extent = result ? Math.min(12, Math.max(4, Math.abs(result.statistic) + 0.75, ...result.critical.map((c) => Math.abs(c) + 0.5))) : 4;
  const domain: [number, number] = [-extent, extent];
  const regions: Array<[number, number]> = !result
    ? []
    : alternative === "two-sided"
      ? [
          [-Infinity, result.critical[0]],
          [result.critical[1], Infinity],
        ]
      : alternative === "less"
        ? [[-Infinity, result.critical[0]]]
        : [[result.critical[0], Infinity]];
  const ticks = useMemo(() => {
    const step = extent > 8 ? 2 : 1;
    const items: { x: number; label: string }[] = [];
    for (let k = -Math.floor(extent / step) * step; k <= extent; k += step) items.push({ x: k, label: formatNumber(k) });
    return items;
  }, [extent]);
  const readout = (x: number) => [
    { label: symbol, value: formatNumber(x) },
    { label: `P(${symbol.toUpperCase()} < ${symbol})`, value: formatPercent(df === null ? normalCdf(x) : tCdf(x, df)) },
    { label: `P(${symbol.toUpperCase()} > ${symbol})`, value: formatPercent(df === null ? normalSf(x) : tSf(x, df)) },
  ];

  const alternativeText = { "two-sided": "farklı", less: "küçük", greater: "büyük" }[alternative];
  const ciText = result
    ? alternative === "two-sided"
      ? `[${formatNumber(result.ci[0])}; ${formatNumber(result.ci[1])}]`
      : alternative === "less"
        ? `μ < ${formatNumber(result.ci[1])}`
        : `μ > ${formatNumber(result.ci[0])}`
    : "";
  const statisticLabel = `${symbol}${df !== null ? `(${df})` : ""}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-6 lg:sticky lg:top-24">
        <Section title="Test">
          <Segmented
            legend="Popülasyon standart sapması (σ) biliniyor mu?"
            name="yontem"
            value={method}
            onChange={setMethod}
            options={[
              { value: "t", label: "Hayır → t testi" },
              { value: "z", label: "Evet → z testi" },
            ]}
          />
          <p className="-mt-2 text-xs text-muted-foreground">
            {method === "t"
              ? "Gerçek hayatta σ çoğunlukla bilinmez; örneklemin standart sapması (s) kullanılır ve t dağılımına başvurulur."
              : "σ, örneklemden değil daha önceki bilgiden (ör. ölçeğin kılavuzu) gelmelidir."}
          </p>
          <Segmented
            legend="Veri"
            name="kaynak"
            value={source}
            onChange={setSource}
            options={[
              { value: "summary", label: "Özet değerler" },
              { value: "raw", label: "Ham veri" },
            ]}
          />
          {source === "summary" ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField id="ortalama" label="Örneklem ortalaması (x̄)" value={mean} onChange={setMean} className="col-span-2" />
              {method === "t" && <NumberField id="s" label="Örneklem std. sapması (s)" value={sd} onChange={setSd} min={0} exclusiveMin />}
              <NumberField id="n" label="Örneklem büyüklüğü (n)" value={n} onChange={setN} integer min={method === "t" ? 2 : 1} className={method === "z" ? "col-span-2" : undefined} />
            </div>
          ) : (
            <Field
              id="ham-veri"
              label="Sayılar"
              hint={
                rawSummary
                  ? `n = ${rawSummary.n} · x̄ = ${formatNumber(rawSummary.mean)} · s = ${formatNumber(rawSummary.sd)}${parsed?.invalid.length ? ` · ${parsed.invalid.length} değer atlandı` : ""}`
                  : "Excel'den sütun yapıştırabilirsin."
              }
            >
              <textarea id="ham-veri" rows={5} value={raw} onChange={(event) => setRaw(event.target.value)} spellCheck={false} className={cn(fieldClass, "resize-y font-mono")} />
            </Field>
          )}
          {method === "z" && <NumberField id="sigma" label="Popülasyon std. sapması (σ)" value={sigma} onChange={setSigma} min={0} exclusiveMin />}
        </Section>

        <Section title="Hipotez">
          <NumberField id="mu0" label="Karşılaştırılacak değer (μ₀)" value={mu0} onChange={setMu0} hint="H₀: μ = μ₀" />
          <Segmented legend="Alternatif hipotez (H₁)" name="yon" value={alternative} onChange={setAlternative} options={ALTERNATIVES} className="grid-cols-3" />
          <Field id="alfa" label="Anlamlılık düzeyi (α)">
            <select id="alfa" value={alpha} onChange={(event) => setAlpha(Number(event.target.value))} className={fieldClass}>
              {ALPHAS.map((value) => (
                <option key={value} value={value}>
                  {formatNumber(value)} ({formatPercent(1 - value, 1)} güven)
                </option>
              ))}
            </select>
          </Field>
        </Section>
      </div>

      <div className="min-w-0 space-y-6">
        {!result ? (
          <Section title="Sonuç">
            <p role="alert" className="flex items-start gap-2 text-sm text-muted-foreground">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              {source === "raw" && (rawSummary?.n ?? 0) < 2 ? "Ham veriye en az 2 sayı gir." : problem}
            </p>
          </Section>
        ) : (
          <>
            <Section title="Sonuç">
              <div
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4",
                  result.reject ? "border-brand-accent/50 bg-brand-light/50 dark:bg-brand-accent/10" : "border-border bg-muted/50",
                )}
              >
                {result.reject ? (
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand-ink" />
                ) : (
                  <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                )}
                <div>
                  <p className="font-semibold text-foreground">{result.reject ? "H₀ reddedilir" : "H₀ reddedilemez"}</p>
                  <p className="mt-1 text-sm leading-relaxed text-foreground/90">
                    p = {formatP(result.pValue)} {result.reject ? "<" : "≥"} α = {formatNumber(alpha)}.{" "}
                    {result.reject
                      ? `Veri, popülasyon ortalamasının ${formatNumber(mu0)} değerinden ${alternativeText} olduğuna dair anlamlı kanıt sunuyor.`
                      : `Veri, popülasyon ortalamasının ${formatNumber(mu0)} değerinden ${alternativeText} olduğunu göstermek için yeterli kanıt sunmuyor. Bu, ortalamanın ${formatNumber(mu0)} olduğunu kanıtlamaz.`}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat emphasis label={`Test istatistiği (${statisticLabel})`} value={formatNumber(result.statistic)} />
                <Stat emphasis label="p-değeri" value={formatP(result.pValue)} hint={alternative === "two-sided" ? "İki yönlü" : "Tek yönlü"} />
                <Stat
                  label="Kritik değer"
                  value={result.critical.length === 2 ? `±${formatNumber(result.critical[1])}` : formatNumber(result.critical[0])}
                  hint={alternative === "two-sided" ? `|${symbol}| bunu aşarsa H₀ reddedilir` : alternative === "less" ? `${symbol} bundan küçükse H₀ reddedilir` : `${symbol} bundan büyükse H₀ reddedilir`}
                />
                <Stat label="Standart hata" value={formatNumber(result.se)} hint={`${method === "z" ? "σ" : "s"} / √n`} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Stat
                  label={`${formatPercent(1 - alpha, 1)} güven ${alternative === "two-sided" ? "aralığı" : "sınırı"} (μ için)`}
                  value={ciText}
                  hint={result.reject ? `μ₀ = ${formatNumber(mu0)} bu aralığın dışında` : `μ₀ = ${formatNumber(mu0)} bu aralığın içinde`}
                />
                <Stat
                  label="Etki büyüklüğü (Cohen d)"
                  value={formatNumber(result.effectSize)}
                  hint={`${effectLabel(result.effectSize)} (|d| 0,2 küçük · 0,5 orta · 0,8 büyük)`}
                />
              </div>
            </Section>

            <Section
              title={`H₀ altında ${method === "z" ? "standart normal dağılım" : `t dağılımı (sd = ${df})`}`}
              description="Taralı bölge ret bölgesidir; test istatistiği oraya düşerse H₀ reddedilir."
            >
              <DensityChart
                pdf={pdf}
                domain={domain}
                regions={regions}
                markers={[{ x: result.statistic, label: `${symbol} = ${formatNumber(result.statistic)}` }]}
                ticks={ticks}
                readout={readout}
                ariaLabel={`${method === "z" ? "Standart normal" : `t (sd = ${df})`} dağılımı; ret bölgesi kritik değer ${result.critical.map((c) => formatNumber(c)).join(" ve ")}; test istatistiği ${formatNumber(result.statistic)}.`}
              />
              {Math.abs(result.statistic) > extent - 0.75 && extent >= 12 && (
                <p className="text-xs text-muted-foreground">Test istatistiği grafiğin sınırının ötesinde; işaret kenarda gösterildi.</p>
              )}
            </Section>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {method === "t"
                ? "t testi, verinin yaklaşık normal dağıldığını varsayar; n küçükse (≈30'un altı) aykırı değerlere ve belirgin çarpıklığa dikkat et. "
                : "z testi, σ'nın bilindiğini ve örneklem ortalamasının normal dağıldığını (n büyükse merkezi limit teoremi) varsayar. "}
              Sonuçlar R&apos;daki t.test ve SciPy ile aynıdır. p-değeri, H₀ doğruysa en az bu kadar uç bir sonucun görülme olasılığıdır; etkinin büyüklüğünü değil,
              kanıtın gücünü gösterir.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
