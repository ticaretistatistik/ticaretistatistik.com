// Türkçe sayı biçimi (ondalık virgül) ve sayı kutuları için okuma.

const SUPERSCRIPT: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

const cache = new Map<string, Intl.NumberFormat>();
function formatter(options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options);
  let value = cache.get(key);
  if (!value) {
    value = new Intl.NumberFormat("tr-TR", options);
    cache.set(key, value);
  }
  return value;
}

/**
 * Sonuç gösterimi: 4 anlamlı basamak civarı, Türkçe ondalık virgül; çok büyük/küçük değerler
 * bilimsel gösterimle ("1,23 × 10⁻⁵").
 */
export function formatNumber(value: number, digits = 4): string {
  if (Number.isNaN(value)) return "—";
  if (value === Infinity) return "∞";
  if (value === -Infinity) return "−∞";
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e9 || abs < 1e-4) {
    const [mantissa, exponent] = value.toExponential(Math.max(0, digits - 1)).split("e");
    const power = String(Number(exponent)).replace(/./g, (char) => SUPERSCRIPT[char] ?? char);
    return `${formatter({ maximumFractionDigits: digits - 1 }).format(Number(mantissa))} × 10${power}`.replace("-", "−");
  }
  const integerDigits = Math.max(1, Math.floor(Math.log10(abs)) + 1);
  const fraction = Math.max(0, digits - integerDigits);
  return formatter({ maximumFractionDigits: Math.min(fraction + (abs < 1 ? 2 : 0), 8) }).format(value).replace("-", "−");
}

/** p-değeri: çok küçükse "< 0,0001". */
export function formatP(p: number) {
  if (Number.isNaN(p)) return "—";
  if (p < 1e-4) return "< 0,0001";
  return formatter({ maximumFractionDigits: 4 }).format(p);
}

/** Yüzde ("%95,45"). */
export function formatPercent(p: number, digits = 2) {
  if (Number.isNaN(p)) return "—";
  return `%${formatter({ maximumFractionDigits: digits }).format(p * 100)}`;
}

/** Excel'e yapıştırmak için: tam duyarlık, ondalık virgül, binlik ayırıcı yok. */
export function formatForCopy(value: number) {
  if (!Number.isFinite(value)) return "";
  return String(Number(value.toPrecision(12))).replace(".", ",");
}

/** Sayı kutusu: "3,5", "3.5", "−2", "1e-3" kabul edilir; geçersizse NaN. */
export function parseNumberInput(text: string) {
  const token = text.trim().replace(/^[−–]/, "-").replace(/\s/g, "");
  if (!token) return NaN;
  // "1.234,5" Türkçe binlik ayırıcı; tek başına "1.234" ondalık (1,234) sayılır
  const normalized = /^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(token) ? token.replace(/\./g, "").replace(",", ".") : token.replace(",", ".");
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(normalized) ? Number(normalized) : NaN;
}
