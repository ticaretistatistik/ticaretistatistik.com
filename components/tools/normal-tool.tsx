"use client";

import { useCallback, useMemo, useState } from "react";
import { DensityChart } from "@/components/tools/charts";
import { NumberField, Section, Segmented, Stat, fieldClass, Field, secondaryButton } from "@/components/tools/tool-parts";
import { normalCdf, normalPdf, normalQuantile, normalSf } from "@/lib/stats/distributions";
import { formatNumber, formatPercent } from "@/lib/stats/format";
import { cn } from "@/lib/utils";

type Mode = "probability" | "value";
type Region = "below" | "above" | "between" | "outside";
type Tail = "left" | "right" | "center";

const REGIONS: { value: Region; label: string }[] = [
  { value: "below", label: "P(X < a)" },
  { value: "above", label: "P(X > a)" },
  { value: "between", label: "P(a < X < b)" },
  { value: "outside", label: "P(X < a veya X > b)" },
];

const TAILS: { value: Tail; label: string }[] = [
  { value: "left", label: "Sol kuyruk" },
  { value: "right", label: "Sağ kuyruk" },
  { value: "center", label: "Ortadaki alan" },
];

/** Olasılığı yüzde ve ondalık olarak, çok küçükse bilimsel gösterimle. */
function probabilityText(p: number) {
  return p > 0 && p < 1e-4 ? formatNumber(p) : `${formatNumber(p, 4)} (${formatPercent(p)})`;
}

export function NormalTool() {
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [mode, setMode] = useState<Mode>("probability");
  const [region, setRegion] = useState<Region>("between");
  const [a, setA] = useState(-1.96);
  const [b, setB] = useState(1.96);
  const [p, setP] = useState(0.95);
  const [tail, setTail] = useState<Tail>("center");

  const z = (x: number) => (x - mu) / sigma;
  const two = region === "between" || region === "outside";
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);

  // Olasılık ve taralı bölgeler
  const probability = useMemo(() => {
    if (mode !== "probability") return null;
    const za = (a - mu) / sigma;
    const zLo = (lo - mu) / sigma;
    const zHi = (hi - mu) / sigma;
    switch (region) {
      case "below":
        return { value: normalCdf(za), regions: [[-Infinity, a]] as Array<[number, number]> };
      case "above":
        return { value: normalSf(za), regions: [[a, Infinity]] as Array<[number, number]> };
      case "between": {
        // Kuyruklarda çıkarma yapmadan: aynı taraftaysa küçük kuyruklar üzerinden
        const value = zLo >= 0 ? normalSf(zLo) - normalSf(zHi) : zHi <= 0 ? normalCdf(zHi) - normalCdf(zLo) : 1 - normalCdf(zLo) - normalSf(zHi);
        return { value: Math.max(0, value), regions: [[lo, hi]] as Array<[number, number]> };
      }
      case "outside":
        return { value: Math.min(1, normalCdf(zLo) + normalSf(zHi)), regions: [[-Infinity, lo], [hi, Infinity]] as Array<[number, number]> };
    }
  }, [mode, region, a, lo, hi, mu, sigma]);

  // Değer bulma
  const quantile = useMemo(() => {
    if (mode !== "value" || !(p > 0 && p < 1)) return null;
    if (tail === "left") {
      const zValue = normalQuantile(p);
      return { values: [mu + sigma * zValue], zs: [zValue], regions: [[-Infinity, mu + sigma * zValue]] as Array<[number, number]> };
    }
    if (tail === "right") {
      const zValue = normalQuantile(1 - p);
      return { values: [mu + sigma * zValue], zs: [zValue], regions: [[mu + sigma * zValue, Infinity]] as Array<[number, number]> };
    }
    const zValue = normalQuantile(0.5 + p / 2);
    return { values: [mu - sigma * zValue, mu + sigma * zValue], zs: [-zValue, zValue], regions: [[mu - sigma * zValue, mu + sigma * zValue]] as Array<[number, number]> };
  }, [mode, p, tail, mu, sigma]);

  // Eksen: μ ± 4σ, girilen sınırlar dışarıdaysa onları da kapsayacak şekilde (en fazla ±10σ)
  const domain = useMemo<[number, number]>(() => {
    const points = mode === "probability" ? (two ? [a, b] : [a]) : (quantile?.values ?? []);
    const finite = points.filter(Number.isFinite);
    const left = Math.max(mu - 10 * sigma, Math.min(mu - 4 * sigma, ...finite.map((x) => x - 0.5 * sigma)));
    const right = Math.min(mu + 10 * sigma, Math.max(mu + 4 * sigma, ...finite.map((x) => x + 0.5 * sigma)));
    return [left, right];
  }, [mode, two, a, b, quantile, mu, sigma]);

  const pdf = useCallback((x: number) => normalPdf((x - mu) / sigma) / sigma, [mu, sigma]);
  const ticks = useMemo(() => {
    const span = (domain[1] - domain[0]) / sigma;
    const step = span > 12 ? 2 : 1;
    const items: { x: number; label: string; sub: string }[] = [];
    for (let k = Math.ceil((domain[0] - mu) / sigma / step) * step; mu + k * sigma <= domain[1] + 1e-9; k += step) {
      items.push({ x: mu + k * sigma, label: formatNumber(mu + k * sigma), sub: `z = ${formatNumber(k)}` });
    }
    return items;
  }, [domain, mu, sigma]);

  const regions = mode === "probability" ? (probability?.regions ?? []) : (quantile?.regions ?? []);
  const markers =
    mode === "probability"
      ? (two ? [lo, hi] : [a]).map((x, index) => ({ x, label: `${two ? (index ? "b" : "a") : "a"} = ${formatNumber(x)}` }))
      : (quantile?.values ?? []).map((x) => ({ x, label: `x = ${formatNumber(x)}` }));

  const readout = (x: number) => [
    { label: "x", value: formatNumber(x) },
    { label: "z", value: formatNumber(z(x)) },
    { label: "P(X < x)", value: formatPercent(normalCdf(z(x))) },
    { label: "P(X > x)", value: formatPercent(normalSf(z(x))) },
  ];

  const sentence = (() => {
    if (mode === "probability" && probability) {
      const percent = formatPercent(probability.value);
      if (region === "below") return `X'in ${formatNumber(a)} değerinden küçük olma olasılığı ${percent}.`;
      if (region === "above") return `X'in ${formatNumber(a)} değerinden büyük olma olasılığı ${percent}.`;
      if (region === "between") return `X'in ${formatNumber(lo)} ile ${formatNumber(hi)} arasında olma olasılığı ${percent}.`;
      return `X'in ${formatNumber(lo)} değerinden küçük ya da ${formatNumber(hi)} değerinden büyük olma olasılığı ${percent}.`;
    }
    if (mode === "value" && quantile) {
      const percent = formatPercent(p);
      if (tail === "left") return `Değerlerin ${percent}'i ${formatNumber(quantile.values[0])} değerinin altında kalır (${formatPercent(p, 0)} yüzdelik).`;
      if (tail === "right") return `Değerlerin ${percent}'i ${formatNumber(quantile.values[0])} değerinin üstünde kalır.`;
      return `Değerlerin ortadaki ${percent}'i ${formatNumber(quantile.values[0])} ile ${formatNumber(quantile.values[1])} arasındadır (μ ± ${formatNumber(quantile.zs[1])}σ).`;
    }
    return null;
  })();

  const chartLabel = sentence ? `Normal dağılım, μ = ${formatNumber(mu)}, σ = ${formatNumber(sigma)}. ${sentence}` : `Normal dağılım, μ = ${formatNumber(mu)}, σ = ${formatNumber(sigma)}.`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-6 lg:sticky lg:top-24">
        <Section
          title="Dağılım"
          action={
            (mu !== 0 || sigma !== 1) && (
              <button
                type="button"
                onClick={() => {
                  setMu(0);
                  setSigma(1);
                }}
                className={cn(secondaryButton, "h-8 shrink-0 px-3 text-xs")}
              >
                Standart normal
              </button>
            )
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberField id="mu" label="Ortalama (μ)" value={mu} onChange={setMu} />
            <NumberField id="sigma" label="Standart sapma (σ)" value={sigma} onChange={setSigma} min={0} exclusiveMin />
          </div>
        </Section>

        <Section title="Hesap">
          <Segmented
            legend="Ne bulmak istiyorsun?"
            hideLegend
            name="mod"
            value={mode}
            onChange={setMode}
            options={[
              { value: "probability", label: "Olasılık bul" },
              { value: "value", label: "Değer bul" },
            ]}
          />
          {mode === "probability" ? (
            <>
              <Field id="bolge" label="Olasılık">
                <select id="bolge" value={region} onChange={(event) => setRegion(event.target.value as Region)} className={fieldClass}>
                  {REGIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <NumberField id="a" label="a" value={a} onChange={setA} hint={`z = ${formatNumber(z(a))}`} />
                {two && <NumberField id="b" label="b" value={b} onChange={setB} hint={`z = ${formatNumber(z(b))}`} />}
              </div>
            </>
          ) : (
            <>
              <Segmented legend="Alan nerede?" name="kuyruk" value={tail} onChange={setTail} options={TAILS} className="grid-cols-3" />
              <NumberField
                id="olasilik"
                label="Olasılık (alan)"
                value={p}
                onChange={setP}
                min={0}
                exclusiveMin
                max={0.999999999999}
                hint={tail === "left" ? "P(X < x) = olasılık; ör. 0,95 → %95. yüzdelik" : tail === "right" ? "P(X > x) = olasılık" : "Ortalamanın iki yanında, toplam alan; ör. 0,95"}
              />
            </>
          )}
        </Section>
      </div>

      <div className="min-w-0 space-y-6">
        <Section title="Sonuç">
          {mode === "probability" && probability && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <Stat emphasis label={REGIONS.find((item) => item.value === region)?.label} value={probabilityText(probability.value)} />
              <Stat label={two ? "z (a)" : "z"} value={formatNumber(z(two ? lo : a))} hint={two ? `a = ${formatNumber(lo)}` : undefined} />
              {two ? <Stat label="z (b)" value={formatNumber(z(hi))} hint={`b = ${formatNumber(hi)}`} /> : <Stat label="Tümleyen" value={formatPercent(1 - probability.value)} hint="1 − olasılık" />}
            </div>
          )}
          {mode === "value" && quantile && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {quantile.values.length === 1 ? (
                <>
                  <Stat emphasis label="x" value={formatNumber(quantile.values[0])} />
                  <Stat label="z" value={formatNumber(quantile.zs[0])} />
                </>
              ) : (
                <>
                  <Stat emphasis label="Alt sınır" value={formatNumber(quantile.values[0])} hint={`z = ${formatNumber(quantile.zs[0])}`} />
                  <Stat emphasis label="Üst sınır" value={formatNumber(quantile.values[1])} hint={`z = ${formatNumber(quantile.zs[1])}`} />
                </>
              )}
            </div>
          )}
          {sentence && <p className="text-sm text-foreground">{sentence}</p>}
          <DensityChart pdf={pdf} domain={domain} regions={regions} markers={markers} ticks={ticks} readout={readout} ariaLabel={chartLabel} />
          <p className="text-xs text-muted-foreground">
            Eğrinin üzerine gel ya da grafiğe odaklanıp ok tuşlarını kullan: her noktada x, z ve olasılıklar görünür.
          </p>
        </Section>

        <Section title="68–95–99,7 kuralı" description="Normal dağılımda değerlerin ortalama çevresinde nasıl yayıldığı:">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((k) => (
              <Stat
                key={k}
                label={`μ ± ${k}σ`}
                value={formatPercent(1 - 2 * normalSf(k))}
                hint={`${formatNumber(mu - k * sigma)} ile ${formatNumber(mu + k * sigma)} arası`}
              />
            ))}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            z-puanı, bir değerin ortalamadan kaç standart sapma uzakta olduğunu söyler: z = (x − μ) / σ. Olasılıklar Excel&apos;deki NORM.DIST ve NORM.INV ile
            aynı sonucu verir; uç kuyruklarda (ör. p &lt; 10⁻¹⁰) bile tüm basamakları doğrudur.
          </p>
        </Section>
      </div>
    </div>
  );
}
