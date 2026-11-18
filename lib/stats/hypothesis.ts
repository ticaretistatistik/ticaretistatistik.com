// Tek örneklem ortalama testi: σ biliniyorsa z, bilinmiyorsa (örneklem s ile) t testi.
import { normalCdf, normalQuantile, normalSf, tCdf, tQuantile, tSf } from "@/lib/stats/distributions";

export type Alternative = "two-sided" | "less" | "greater";
export type TestMethod = "z" | "t";

export interface OneSampleInput {
  mean: number;
  /** z testinde popülasyon σ, t testinde örneklem s. */
  sd: number;
  n: number;
  mu0: number;
  alpha: number;
  alternative: Alternative;
  method: TestMethod;
}

export interface OneSampleResult {
  se: number;
  statistic: number;
  /** Serbestlik derecesi (yalnızca t). */
  df: number | null;
  pValue: number;
  /** Kritik değer(ler): iki yönlüde ±c, tek yönlüde tek sınır. */
  critical: number[];
  /** Testle tutarlı güven aralığı (tek yönlüde tek taraflı sınır, diğer uç ±∞). */
  ci: [number, number];
  reject: boolean;
  /** Cohen d = (x̄ − μ₀) / s. */
  effectSize: number;
}

export function validateOneSample(input: OneSampleInput): string | null {
  if (![input.mean, input.sd, input.n, input.mu0].every(Number.isFinite)) return "Tüm değerleri gir.";
  if (!(input.sd > 0)) return input.method === "z" ? "Popülasyon standart sapması (σ) sıfırdan büyük olmalı." : "Standart sapma (s) sıfırdan büyük olmalı.";
  if (!Number.isInteger(input.n) || input.n < (input.method === "t" ? 2 : 1)) return input.method === "t" ? "t testi için n en az 2 olmalı." : "n en az 1 olmalı.";
  if (!(input.alpha > 0 && input.alpha < 1)) return "α 0 ile 1 arasında olmalı.";
  return null;
}

export function oneSampleTest(input: OneSampleInput): OneSampleResult {
  const { mean, sd, n, mu0, alpha, alternative, method } = input;
  const se = sd / Math.sqrt(n);
  const statistic = (mean - mu0) / se;
  const df = method === "t" ? n - 1 : null;
  const cdf = (x: number) => (df === null ? normalCdf(x) : tCdf(x, df));
  const sf = (x: number) => (df === null ? normalSf(x) : tSf(x, df));
  const quantile = (p: number) => (df === null ? normalQuantile(p) : tQuantile(p, df));

  let pValue: number;
  let critical: number[];
  let ci: [number, number];
  if (alternative === "two-sided") {
    pValue = Math.min(1, 2 * sf(Math.abs(statistic)));
    const c = quantile(1 - alpha / 2);
    critical = [-c, c];
    ci = [mean - c * se, mean + c * se];
  } else if (alternative === "less") {
    pValue = cdf(statistic);
    const c = quantile(alpha);
    critical = [c];
    ci = [-Infinity, mean - c * se];
  } else {
    pValue = sf(statistic);
    const c = quantile(1 - alpha);
    critical = [c];
    ci = [mean - c * se, Infinity];
  }
  return { se, statistic, df, pValue, critical, ci, reject: pValue < alpha, effectSize: (mean - mu0) / sd };
}
