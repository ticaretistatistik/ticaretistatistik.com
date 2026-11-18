// Tanımlayıcı istatistik: yapıştırılan veriyi okuma, özet istatistikler, histogram ve aykırı değerler.
import { tQuantile } from "@/lib/stats/distributions";

export type CommaMode = "auto" | "decimal" | "separator";

export interface ParsedNumbers {
  values: number[];
  invalid: string[];
  /** Virgülün nasıl okunduğu (otomatik seçimde tahmin edilen). */
  comma: "decimal" | "separator";
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
const TR_THOUSANDS = /^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/;

/**
 * Sayı listesini okur: boşluk, satır sonu, sekme (Excel sütunu) ya da noktalı virgülle ayrılmış.
 * Virgül iki anlama gelebilir: Türkçe ondalık ("3,5") ya da liste ayırıcı ("4, 8, 15").
 * Otomatikte virgülden sonra boşluk varsa ya da bir sayıda birden çok virgül geçiyorsa ayırıcı,
 * yoksa ondalık sayılır.
 */
export function parseNumbers(text: string, mode: CommaMode = "auto"): ParsedNumbers {
  const trimmed = text.trim();
  if (!trimmed) return { values: [], invalid: [], comma: mode === "separator" ? "separator" : "decimal" };
  const tokens = trimmed.split(/[\s;]+/).filter(Boolean);
  const comma: ParsedNumbers["comma"] =
    mode !== "auto"
      ? mode
      : /,\s/.test(trimmed) || /,$/.test(trimmed) || /["']\s*,\s*["']/.test(trimmed) || tokens.some((token) => (token.match(/,/g)?.length ?? 0) > 1 || (/\./.test(token) && /,/.test(token) && !TR_THOUSANDS.test(token)))
        ? "separator"
        : "decimal";

  const parts = comma === "separator" ? trimmed.split(/[\s;,]+/).filter(Boolean) : tokens;
  // "1.234" yalnızca listede virgüllü (Türkçe) sayılar da varsa binlik ayırıcıyla yazılmış sayılır
  const turkish = comma === "decimal" && tokens.some((token) => token.includes(","));
  const values: number[] = [];
  const invalid: string[] = [];
  for (const raw of parts) {
    let token = raw.replace(/^["']|["']$/g, "");
    if (comma === "decimal") token = turkish && TR_THOUSANDS.test(token) ? token.replace(/\./g, "").replace(",", ".") : token.replace(",", ".");
    if (NUMBER.test(token)) {
      const value = Number(token);
      if (Number.isFinite(value)) {
        values.push(value);
        continue;
      }
    }
    invalid.push(raw);
  }
  return { values, invalid, comma };
}

/** Doğrusal ara değerli yüzdelik (R tip 7; Excel QUARTILE.INC / PERCENTILE.INC ile aynı). */
export function quantileSorted(sorted: number[], q: number) {
  if (!sorted.length) return NaN;
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (position - lower) * (sorted[upper] - sorted[lower]);
}

export interface Description {
  n: number;
  sum: number;
  mean: number;
  median: number;
  /** En sık değerler; her değer bir kez geçiyorsa boş. */
  modes: number[];
  modeCount: number;
  min: number;
  max: number;
  range: number;
  variance: number;
  sd: number;
  /** Ortalamanın standart hatası (s/√n). */
  se: number;
  q1: number;
  q3: number;
  iqr: number;
  /** Değişim katsayısı (s / |x̄|). */
  cv: number;
  skewness: number;
  /** Fazlalık basıklığı (normal dağılımda 0). */
  kurtosis: number;
  /** Ortalama için %95 güven aralığı (t); yalnızca örneklemde. */
  ci95: [number, number] | null;
  /** Tukey çitleri (Q1 − 1,5·IQR, Q3 + 1,5·IQR) ve dışında kalanlar. */
  fences: [number, number];
  outliers: number[];
  /** Çitlerin içindeki en küçük ve en büyük değer (kutu grafiğinin bıyıkları). */
  whiskers: [number, number];
  sorted: number[];
}

export function describe(values: number[], sample: boolean): Description | null {
  const n = values.length;
  if (!n) return null;
  const sorted = [...values].sort((a, b) => a - b);
  // Kahan toplamı: çok sayıda ondalıklı değerde yuvarlama birikmesin
  let sum = 0;
  let carry = 0;
  for (const value of values) {
    const y = value - carry;
    const t = sum + y;
    carry = t - sum - y;
    sum = t;
  }
  const mean = sum / n;
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (const value of values) {
    const d = value - mean;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  }
  const divisor = sample ? n - 1 : n;
  const variance = divisor > 0 ? m2 / divisor : NaN;
  const sd = Math.sqrt(variance);

  // Çarpıklık ve basıklık: örneklemde Excel SKEW/KURT (düzeltilmiş), popülasyonda SKEW.P ve g2
  let skewness = NaN;
  let kurtosis = NaN;
  if (m2 > 0) {
    if (sample) {
      if (n >= 3) skewness = (n / ((n - 1) * (n - 2))) * (m3 / sd ** 3);
      if (n >= 4) kurtosis = ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * (m4 / sd ** 4) - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
    } else {
      skewness = m3 / n / (m2 / n) ** 1.5;
      kurtosis = m4 / n / (m2 / n) ** 2 - 3;
    }
  }

  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const modeCount = Math.max(...Array.from(counts.values()));
  const modes = modeCount > 1 ? Array.from(counts.entries()).filter(([, count]) => count === modeCount).map(([value]) => value).sort((a, b) => a - b) : [];

  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  const fences: [number, number] = [q1 - 1.5 * iqr, q3 + 1.5 * iqr];
  const inside = sorted.filter((value) => value >= fences[0] && value <= fences[1]);
  const se = sd / Math.sqrt(n);
  const ci95: [number, number] | null = sample && n >= 2 && Number.isFinite(se) ? ((t) => [mean - t * se, mean + t * se])(tQuantile(0.975, n - 1)) : null;

  return {
    n,
    sum,
    mean,
    median: quantileSorted(sorted, 0.5),
    modes,
    modeCount,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    variance,
    sd,
    se,
    q1,
    q3,
    iqr,
    cv: mean !== 0 ? sd / Math.abs(mean) : NaN,
    skewness,
    kurtosis,
    ci95,
    fences,
    outliers: sorted.filter((value) => value < fences[0] || value > fences[1]),
    whiskers: inside.length ? [inside[0], inside[inside.length - 1]] : [sorted[0], sorted[n - 1]],
    sorted,
  };
}

/** 1, 2, 2.5, 5 × 10ᵏ basamaklarından "yuvarlak" adım (yukarı ya da en yakına yuvarlayarak). */
export function niceStep(raw: number, rounding: "up" | "nearest" = "up") {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const steps = [1, 2, 2.5, 5, 10];
  const nice =
    rounding === "up"
      ? (steps.find((step) => fraction <= step) ?? 10)
      : steps.reduce((best, step) => (Math.abs(Math.log(step / fraction)) < Math.abs(Math.log(best / fraction)) ? step : best));
  return nice * power;
}

export interface Bin {
  from: number;
  to: number;
  count: number;
}

export interface Histogram {
  bins: Bin[];
  /** Tam sayı verisi: aralıklar tam sayıların ortasına oturur (ör. 0,5–1,5 → "1"). */
  discrete: boolean;
}

/**
 * Histogram aralıkları: Freedman–Diaconis genişliği (IQR sıfırsa Sturges), yuvarlak sınırlara
 * oturtulur. Sürekli veride aralıklar [a, b) biçimindedir, sonuncusu kapalı. Tam sayı verisinde
 * genişlik en az 1'dir ve sınırlar ±0,5 kaydırılır; böylece her tam sayı tek bir aralığa düşer.
 */
export function histogram(sorted: number[], maxBins = 30): Histogram {
  const n = sorted.length;
  if (!n) return { bins: [], discrete: false };
  const min = sorted[0];
  const max = sorted[n - 1];
  const discrete = sorted.every(Number.isInteger);
  if (min === max) return { bins: [{ from: min - 0.5, to: max + 0.5, count: n }], discrete };

  const iqr = quantileSorted(sorted, 0.75) - quantileSorted(sorted, 0.25);
  const span = max - min;
  const sturges = Math.ceil(Math.log2(n)) + 1;
  const fd = iqr > 0 ? (2 * iqr) / Math.cbrt(n) : 0;
  let width: number;
  if (discrete && span + 1 <= 15) {
    // Az sayıda farklı tam sayı (zar, Likert, puan): her değer kendi çubuğu
    width = 1;
  } else {
    width = niceStep(fd > 0 ? Math.max(fd, span / maxBins) : span / sturges, "nearest");
    if (discrete) width = Math.max(1, Math.round(width));
    // Çok kaba histogram olmasın: yeterli veri varsa en az 5 aralık
    while (n >= 20 && span / width < 5 && width > (discrete ? 1 : 0)) {
      const smaller = niceStep(width / 2, "nearest");
      if (smaller >= width || (discrete && smaller < 1)) break;
      width = discrete ? Math.max(1, Math.round(smaller)) : smaller;
    }
  }

  const layout = (w: number) => {
    if (discrete) {
      const first = Math.floor(min / w) * w;
      const count = Math.floor((max - first) / w) + 1;
      return { start: first - 0.5, count };
    }
    const first = Math.floor(min / w) * w;
    return { start: first, count: Math.max(1, Math.ceil((max - first) / w)) };
  };
  let { start, count } = layout(width);
  while (count > maxBins) {
    width = niceStep(width * 1.5);
    if (discrete) width = Math.max(1, Math.round(width));
    ({ start, count } = layout(width));
  }
  const bins: Bin[] = Array.from({ length: count }, (_, index) => ({ from: start + index * width, to: start + (index + 1) * width, count: 0 }));
  for (const value of sorted) {
    const index = Math.min(count - 1, Math.floor((value - start) / width + 1e-9));
    bins[index].count += 1;
  }
  return { bins, discrete };
}
