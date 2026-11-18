"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, ClipboardCopy, Eraser, Sparkles } from "lucide-react";
import { HistogramChart, formatBin } from "@/components/tools/charts";
import { Field, Section, Segmented, Stat, fieldClass, secondaryButton } from "@/components/tools/tool-parts";
import { describe, histogram, parseNumbers, type CommaMode, type Description } from "@/lib/stats/descriptive";
import { formatForCopy, formatNumber, formatPercent } from "@/lib/stats/format";
import { cn } from "@/lib/utils";

const SAMPLE = "62 71 55 80 68 74 90 47 66 73 85 58 77 69 72 64 81 59 70 76 95 38 67 74 63";

function skewText(value: number) {
  if (!Number.isFinite(value)) return "En az 3 değer gerekir.";
  if (value > 1) return "Belirgin sağa çarpık (uzun kuyruk büyük değerlerde).";
  if (value > 0.5) return "Hafif sağa çarpık.";
  if (value < -1) return "Belirgin sola çarpık (uzun kuyruk küçük değerlerde).";
  if (value < -0.5) return "Hafif sola çarpık.";
  return "Yaklaşık simetrik.";
}

function kurtosisText(value: number) {
  if (!Number.isFinite(value)) return "En az 4 değer gerekir.";
  if (value > 1) return "Normalden sivri, kuyrukları kalın.";
  if (value < -1) return "Normalden basık, kuyrukları ince.";
  return "Normal dağılıma yakın.";
}

/** Excel'e yapıştırılabilir sonuç tablosu (sekmeyle ayrılmış, ondalık virgül). */
function resultTable(d: Description, sample: boolean) {
  const rows: [string, number | string][] = [
    ["n", d.n],
    ["Toplam", d.sum],
    ["Ortalama", d.mean],
    ["Medyan", d.median],
    ["Mod", d.modes.length ? d.modes.map(formatForCopy).join("; ") : "yok"],
    [sample ? "Varyans (s²)" : "Varyans (σ²)", d.variance],
    [sample ? "Standart sapma (s)" : "Standart sapma (σ)", d.sd],
    ["Ortalamanın standart hatası", d.se],
    ["Değişim katsayısı", d.cv],
    ["En küçük", d.min],
    ["Q1", d.q1],
    ["Q3", d.q3],
    ["En büyük", d.max],
    ["Aralık", d.range],
    ["Çeyrekler açıklığı (IQR)", d.iqr],
    ["Çarpıklık", d.skewness],
    ["Basıklık (fazlalık)", d.kurtosis],
  ];
  if (d.ci95) rows.push(["%95 GA alt", d.ci95[0]], ["%95 GA üst", d.ci95[1]]);
  return ["İstatistik\tDeğer", ...rows.map(([label, value]) => `${label}\t${typeof value === "number" ? formatForCopy(value) : value}`)].join("\n");
}

export function DescriptiveTool() {
  const [text, setText] = useState(SAMPLE);
  const [comma, setComma] = useState<CommaMode>("auto");
  const [kind, setKind] = useState<"sample" | "population">("sample");
  const [copied, setCopied] = useState<boolean | null>(null);
  const sample = kind === "sample";

  const parsed = useMemo(() => parseNumbers(text, comma), [text, comma]);
  const result = useMemo(() => describe(parsed.values, sample), [parsed.values, sample]);
  const bins = useMemo(() => (result ? histogram(result.sorted) : null), [result]);
  const hasComma = text.includes(",");

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(resultTable(result, sample));
      setCopied(true);
    } catch {
      setCopied(false);
    }
    setTimeout(() => setCopied(null), 3000);
  };

  const s = sample ? "s" : "σ";
  const mean = sample ? "x̄" : "μ";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-6 lg:sticky lg:top-24">
        <Section title="Veri">
          <Field
            id="veri"
            label="Sayılar"
            hint="Excel'den bir sütunu kopyalayıp yapıştırabilirsin. Boşluk, satır sonu, noktalı virgül ya da virgülle ayır."
          >
            <textarea id="veri" rows={9} value={text} onChange={(event) => setText(event.target.value)} spellCheck={false} placeholder="Ör. 3,5 4,2 5,1 …" className={cn(fieldClass, "resize-y font-mono")} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setText(SAMPLE)} className={cn(secondaryButton, "h-9 px-3 text-xs")}>
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              Örnek veri
            </button>
            <button type="button" onClick={() => setText("")} className={cn(secondaryButton, "h-9 px-3 text-xs")}>
              <Eraser aria-hidden="true" className="h-3.5 w-3.5" />
              Temizle
            </button>
          </div>
          <p className="text-sm text-foreground" aria-live="polite">
            <span className="font-semibold tabular-nums">{parsed.values.length}</span> sayı okundu
            {hasComma && <span className="text-muted-foreground"> · virgül {parsed.comma === "decimal" ? "ondalık ayırıcı (3,5)" : "sayı ayırıcı (3, 5)"} olarak okundu</span>}
          </p>
          {hasComma && (
            <Field id="virgul" label="Virgül nasıl okunsun?">
              <select id="virgul" value={comma} onChange={(event) => setComma(event.target.value as CommaMode)} className={fieldClass}>
                <option value="auto">Otomatik</option>
                <option value="decimal">Ondalık ayırıcı (3,5 = üç buçuk)</option>
                <option value="separator">Sayı ayırıcı (3,5 = üç ve beş)</option>
              </select>
            </Field>
          )}
          {parsed.invalid.length > 0 && (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Sayı olmadığı için {parsed.invalid.length} değer atlandı: <span className="break-all font-mono">{parsed.invalid.slice(0, 5).join(", ")}</span>
                {parsed.invalid.length > 5 && " …"}
              </span>
            </p>
          )}
          <Segmented
            legend="Veri neyi temsil ediyor?"
            name="kitle"
            value={kind}
            onChange={setKind}
            options={[
              { value: "sample", label: "Örneklem" },
              { value: "population", label: "Popülasyonun tamamı" },
            ]}
          />
          <p className="-mt-2 text-xs text-muted-foreground">
            {sample
              ? "Varyans n − 1'e bölünür (Excel VAR.S, STDEV.S). Verin daha büyük bir grubun parçasıysa bunu seç."
              : "Varyans n'ye bölünür (Excel VAR.P, STDEV.P). Yalnızca ilgilendiğin grubun tamamı elindeyse."}
          </p>
        </Section>
      </div>

      <div className="min-w-0 space-y-6">
        {!result || !bins ? (
          <Section title="Sonuçlar">
            <p className="text-sm text-muted-foreground">Sonuçları görmek için soldaki kutuya sayı yaz ya da yapıştır.</p>
          </Section>
        ) : (
          <>
            <Section
              title="Özet"
              action={
                <button type="button" onClick={copy} className={cn(secondaryButton, "h-9 shrink-0 px-3 text-xs")}>
                  {copied ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : <ClipboardCopy aria-hidden="true" className="h-3.5 w-3.5" />}
                  {copied ? "Kopyalandı" : copied === false ? "Kopyalanamadı" : "Excel için kopyala"}
                </button>
              }
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat emphasis label={`Ortalama (${mean})`} value={formatNumber(result.mean)} />
                <Stat emphasis label="Medyan" value={formatNumber(result.median)} />
                <Stat emphasis label={`Standart sapma (${s})`} value={formatNumber(result.sd)} />
                <Stat emphasis label="n" value={result.n} />
              </div>
              {result.ci95 && (
                <p className="rounded-xl bg-muted/60 p-3 text-sm text-foreground">
                  Ortalama için <strong>%95 güven aralığı:</strong>{" "}
                  <span className="font-semibold tabular-nums">
                    [{formatNumber(result.ci95[0])}; {formatNumber(result.ci95[1])}]
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Aynı yöntemle çekilen örneklemlerin %95&apos;inde bu şekilde kurulan aralık gerçek ortalamayı içerir (t dağılımı, sd = {result.n - 1}).
                  </span>
                </p>
              )}
            </Section>

            <Section title="Dağılım" description="Histogram ve altında kutu grafiği. Çubukların ya da kutunun üzerine gel, değerleri gör.">
              <HistogramChart
                histogram={bins}
                description={result}
                ariaLabel={`${result.n} değerin histogramı ve kutu grafiği. Medyan ${formatNumber(result.median)}, Q1 ${formatNumber(result.q1)}, Q3 ${formatNumber(result.q3)}, ${result.outliers.length} aykırı değer.`}
              />
              <p className="text-xs text-muted-foreground">
                Kutu, verinin ortadaki yarısını (Q1–Q3) gösterir; içindeki çizgi medyan, ◆ ortalama. Bıyıklar 1,5 × IQR içindeki en uç değerlere uzanır, dışında
                kalanlar nokta olarak gösterilir.
              </p>
              <details className="group rounded-xl border border-border">
                <summary className="cursor-pointer select-none rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-muted">Frekans tablosu</summary>
                <div className="overflow-x-auto px-4 pb-3">
                  <table className="w-full text-left text-sm tabular-nums">
                    <thead className="text-xs text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Aralık</th>
                        <th className="py-2 pr-4 text-right font-medium">Frekans</th>
                        <th className="py-2 pr-4 text-right font-medium">Oran</th>
                        <th className="py-2 text-right font-medium">Birikimli</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {bins.bins.map((bin, index) => {
                        const cumulative = bins.bins.slice(0, index + 1).reduce((total, item) => total + item.count, 0);
                        return (
                          <tr key={bin.from}>
                            <td className="py-1.5 pr-4">{formatBin(bin.from, bin.to, bins.discrete)}</td>
                            <td className="py-1.5 pr-4 text-right">{bin.count}</td>
                            <td className="py-1.5 pr-4 text-right">{formatPercent(bin.count / result.n, 1)}</td>
                            <td className="py-1.5 text-right">{formatPercent(cumulative / result.n, 1)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {!bins.discrete && <p className="mt-2 text-xs text-muted-foreground">Aralıklar alt sınırı içerir, üst sınırı içermez (son aralık hariç).</p>}
                </div>
              </details>
            </Section>

            <Section title="Tüm istatistikler">
              <h3 className="text-sm font-semibold text-muted-foreground">Merkezi eğilim</h3>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <Stat label={`Ortalama (${mean})`} value={formatNumber(result.mean)} hint="Değerlerin toplamı / n" />
                <Stat label="Medyan" value={formatNumber(result.median)} hint="Sıralı verinin ortası; aykırı değerlerden az etkilenir" />
                <Stat
                  label="Mod"
                  value={result.modes.length === 0 ? "Yok" : result.modes.length > 4 ? `${result.modes.length} değer` : result.modes.map((value) => formatNumber(value)).join("; ")}
                  hint={result.modes.length ? `En sık değer (${result.modeCount} kez)` : "Her değer bir kez geçiyor"}
                />
              </div>
              <h3 className="pt-2 text-sm font-semibold text-muted-foreground">Yayılım</h3>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <Stat label={`Varyans (${s}²)`} value={formatNumber(result.variance)} hint={sample ? "Kareler toplamı / (n − 1)" : "Kareler toplamı / n"} />
                <Stat label={`Standart sapma (${s})`} value={formatNumber(result.sd)} hint="Değerlerin ortalamadan tipik uzaklığı" />
                <Stat label="Değişim katsayısı" value={Number.isFinite(result.cv) ? formatPercent(result.cv, 1) : "—"} hint={`${s} / |${mean}|; farklı ölçekleri karşılaştırmak için`} />
                <Stat label="Aralık" value={formatNumber(result.range)} hint="En büyük − en küçük" />
                <Stat label="Çeyrekler açıklığı (IQR)" value={formatNumber(result.iqr)} hint="Q3 − Q1; ortadaki %50'nin genişliği" />
                {sample && <Stat label="Ortalamanın standart hatası" value={formatNumber(result.se)} hint="s / √n" />}
              </div>
              <h3 className="pt-2 text-sm font-semibold text-muted-foreground">Konum (beş sayı özeti)</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <Stat label="En küçük" value={formatNumber(result.min)} />
                <Stat label="Q1 (%25)" value={formatNumber(result.q1)} />
                <Stat label="Medyan (%50)" value={formatNumber(result.median)} />
                <Stat label="Q3 (%75)" value={formatNumber(result.q3)} />
                <Stat label="En büyük" value={formatNumber(result.max)} className="col-span-2 sm:col-span-1" />
              </div>
              <h3 className="pt-2 text-sm font-semibold text-muted-foreground">Şekil</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Stat label="Çarpıklık" value={formatNumber(result.skewness)} hint={skewText(result.skewness)} />
                <Stat label="Basıklık (fazlalık)" value={formatNumber(result.kurtosis)} hint={kurtosisText(result.kurtosis)} />
              </div>
              <h3 className="pt-2 text-sm font-semibold text-muted-foreground">Aykırı değerler</h3>
              <p className="text-sm text-foreground">
                {result.outliers.length === 0 ? (
                  "Yok."
                ) : (
                  <>
                    <span className="font-semibold">{result.outliers.length}</span> değer çitlerin dışında:{" "}
                    <span className="font-mono">{result.outliers.slice(0, 20).map((value) => formatNumber(value)).join("; ")}</span>
                    {result.outliers.length > 20 && " …"}
                  </>
                )}
                <span className="block text-xs text-muted-foreground">
                  Çitler: Q1 − 1,5 × IQR = {formatNumber(result.fences[0])} ve Q3 + 1,5 × IQR = {formatNumber(result.fences[1])} (Tukey yöntemi).
                </span>
              </p>
            </Section>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Çeyrekler Excel&apos;deki QUARTILE.INC ve R&apos;ın varsayılan yöntemiyle hesaplanır; SPSS başka bir yöntem kullandığı için küçük farklar görülebilir.
              Çarpıklık ve basıklık{sample ? " Excel'deki SKEW ve KURT ile aynıdır" : " popülasyon formülleriyle (SKEW.P) hesaplanır"}. Hesaplar tarayıcında yapılır,
              veri hiçbir yere gönderilmez.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
