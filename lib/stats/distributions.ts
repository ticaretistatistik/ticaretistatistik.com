// Normal ve Student t dağılımları: yoğunluk, birikimli olasılık, kuyruk olasılığı ve ters (değer bulma).
// Bağımlılık yok; tarayıcıda çalışır. Kuyruk olasılıkları doğrudan hesaplanır (1 − Φ(x) çıkarması
// yapılmaz), böylece p = 1e-12 gibi küçük değerler de anlamlı basamaklarıyla doğru çıkar.
// Doğruluk SciPy'ye karşı sınanmıştır (normalde göreli hata ~1e-15, t'de ~1e-10).

const SQRT_2PI = Math.sqrt(2 * Math.PI);

/** Standart normal yoğunluk φ(z). */
export function normalPdf(z: number) {
  return Math.exp(-0.5 * z * z) / SQRT_2PI;
}

/**
 * Φ(z) ve 1 − Φ(z) birlikte, ikisi de göreli hassasiyetle: W. J. Cody'nin rasyonel yaklaşımları
 * (R'ın pnorm_both uygulamasıyla aynı katsayılar; göreli hata ~1e-15).
 */
const CODY_A = [2.2352520354606839287, 161.02823106855587881, 1067.6894854603709582, 18154.981253343561249, 0.065682337918207449113];
const CODY_B = [47.20258190468824187, 976.09855173777669322, 10260.932208618978205, 45507.789335026729956];
const CODY_C = [
  0.39894151208813466764, 8.8831497943883759412, 93.506656132177855979, 597.27027639480026226, 2494.5375852903726711, 6848.1904505362823326, 11602.651437647350124,
  9842.7148383839780218, 1.0765576773720192317e-8,
];
const CODY_D = [22.266688044328115691, 235.38790178262499861, 1519.377599407554805, 6485.558298266760755, 18615.571640885098091, 34900.952721145977266, 38912.003286093271411, 19685.429676859990727];
const CODY_P = [0.21589853405795699, 0.1274011611602473639, 0.022235277870649807, 0.001421619193227893466, 2.9112874951168792e-5, 0.02307344176494017303];
const CODY_Q = [1.28426009614491121, 0.468238212480865118, 0.0659881378689285515, 0.00378239633202758244, 7.29751555083966205e-5];
const INV_SQRT_2PI = 0.398942280401432677939946059934;

/** e^(−x²/2), x² terimini iki parçada hesaplayarak (büyük x'te yuvarlama hatası birikmesin). */
function gaussianFactor(x: number) {
  const head = Math.trunc(x * 16) / 16;
  const delta = (x - head) * (x + head);
  return Math.exp(-head * head * 0.5) * Math.exp(-delta * 0.5);
}

function normalBoth(x: number): [number, number] {
  const y = Math.abs(x);
  if (y <= 0.67448975) {
    let numerator = 0;
    let denominator = 0;
    if (y > 1e-300) {
      const square = x * x;
      numerator = CODY_A[4] * square;
      denominator = square;
      for (let i = 0; i < 3; i++) {
        numerator = (numerator + CODY_A[i]) * square;
        denominator = (denominator + CODY_B[i]) * square;
      }
    }
    const temp = (x * (numerator + CODY_A[3])) / (denominator + CODY_B[3]);
    return [0.5 + temp, 0.5 - temp];
  }
  let lower: number;
  if (y <= 5.656854249492380195206754896838) {
    let numerator = CODY_C[8] * y;
    let denominator = y;
    for (let i = 0; i < 7; i++) {
      numerator = (numerator + CODY_C[i]) * y;
      denominator = (denominator + CODY_D[i]) * y;
    }
    lower = (gaussianFactor(y) * (numerator + CODY_C[7])) / (denominator + CODY_D[7]);
  } else if (y < 40) {
    const inverseSquare = 1 / (x * x);
    let numerator = CODY_P[5] * inverseSquare;
    let denominator = inverseSquare;
    for (let i = 0; i < 4; i++) {
      numerator = (numerator + CODY_P[i]) * inverseSquare;
      denominator = (denominator + CODY_Q[i]) * inverseSquare;
    }
    const temp = (inverseSquare * (numerator + CODY_P[4])) / (denominator + CODY_Q[4]);
    lower = (gaussianFactor(y) * (INV_SQRT_2PI - temp)) / y;
  } else {
    lower = 0;
  }
  // lower = Φ(−|x|)
  return x > 0 ? [1 - lower, lower] : [lower, 1 - lower];
}

/** Φ(z) = P(Z ≤ z). */
export function normalCdf(z: number) {
  if (Number.isNaN(z)) return NaN;
  return normalBoth(z)[0];
}

/** P(Z > z), büyük z için de hassas. */
export function normalSf(z: number) {
  return normalCdf(-z);
}

/** Φ⁻¹(p): Acklam'ın yaklaşımı + bir Halley adımı (≈ makine duyarlılığı). */
export function normalQuantile(p: number) {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  let x: number;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - low) {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // Halley düzeltmesi; üst kuyrukta hata, alt kuyruk simetrisiyle hesaplanır
  const error = p > 0.5 ? -(normalSf(x) - (1 - p)) : normalCdf(x) - p;
  const u = error * SQRT_2PI * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

/** ln Γ(x), Lanczos (g = 7, 9 terim). */
export function logGamma(x: number): number {
  const g = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - logGamma(1 - x);
  const z = x - 1;
  let sum = g[0];
  for (let i = 1; i < 9; i++) sum += g[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(sum);
}

/** Düzenlenmiş eksik beta fonksiyonu için sürekli kesir (Lentz yöntemi). */
function betaContinuedFraction(x: number, a: number, b: number) {
  const tiny = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return h;
}

/** I_x(a, b): düzenlenmiş eksik beta fonksiyonu. */
export function regularizedBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  if (x < (a + 1) / (a + b + 2)) return (front * betaContinuedFraction(x, a, b)) / a;
  return 1 - (front * betaContinuedFraction(1 - x, b, a)) / b;
}

/** Student t yoğunluğu. */
export function tPdf(t: number, df: number) {
  const logC = logGamma((df + 1) / 2) - logGamma(df / 2) - 0.5 * Math.log(df * Math.PI);
  return Math.exp(logC - ((df + 1) / 2) * Math.log1p((t * t) / df));
}

/** P(T > |t|): tek kuyruk, doğrudan (küçük p'lerde hassas). */
function tTailOfAbs(t: number, df: number) {
  if (!Number.isFinite(t)) return 0;
  const x = df / (df + t * t);
  return 0.5 * regularizedBeta(x, df / 2, 0.5);
}

/** P(T ≤ t). */
export function tCdf(t: number, df: number) {
  if (Number.isNaN(t) || !(df > 0)) return NaN;
  if (df > 1e7) return normalCdf(t);
  const tail = tTailOfAbs(t, df);
  return t > 0 ? 1 - tail : tail;
}

/** P(T > t). */
export function tSf(t: number, df: number) {
  return tCdf(-t, df);
}

/** t dağılımında P(T ≤ t) = p olan t. */
export function tQuantile(p: number, df: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1 || !(df > 0)) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  if (df > 1e7) return normalQuantile(p);
  // Simetri: alt kuyrukta çözüp işaretini çevir (küçük olasılıklarda hassasiyet korunur)
  if (p > 0.5) return -tQuantile(1 - p, df);
  // Cauchy: tan(π(p − ½)) = −1/tan(πp); ikinci biçim küçük p'de hassasiyeti korur
  if (df === 1) return -1 / Math.tan(Math.PI * p);
  if (df === 2) return (2 * p - 1) / Math.sqrt(2 * p * (1 - p));

  // Başlangıç: Cornish–Fisher açılımı; sonra kuyruk olasılığı üzerinden Newton, gerekirse ikiye bölme
  const z = normalQuantile(p);
  const g1 = (z ** 3 + z) / 4;
  const g2 = (5 * z ** 5 + 16 * z ** 3 + 3 * z) / 96;
  const g3 = (3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) / 384;
  let t = z + g1 / df + g2 / df ** 2 + g3 / df ** 3;
  if (!(t < 0)) t = -1;

  let lo = -Infinity;
  let hi = 0;
  for (let i = 0; i < 200; i++) {
    const f = tTailOfAbs(t, df) - p; // t < 0 için tTailOfAbs = P(T ≤ t)
    if (f > 0) hi = t;
    else lo = t;
    if (Math.abs(f) <= 1e-15 * p) break;
    let next = t - f / tPdf(t, df);
    if (!(next < hi) || !(next > lo) || !Number.isFinite(next)) next = Number.isFinite(lo) ? (lo + hi) / 2 : 2 * Math.min(t, -1);
    if (Math.abs(next - t) <= 1e-14 * Math.abs(t)) {
      t = next;
      break;
    }
    t = next;
  }
  return t;
}
