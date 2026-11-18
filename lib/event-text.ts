// Google Takvim açıklamaları HTML içerebilir (<br>, <a>, <b>, <ul>…). Sayfaya HTML olarak
// basmak, takvimi düzenleyebilen herkesin siteye betik eklemesine yol açar; bu yüzden
// açıklama düz metne çevrilir, bağlantılar metin içinde güvenli biçimde gösterilir.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const value = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value < 0x110000 ? String.fromCodePoint(value) : "";
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

/** Google'ın yönlendirme adresini (google.com/url?q=…) asıl adrese çevirir. */
function unwrapGoogleUrl(href: string) {
  try {
    const url = new URL(href);
    if (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname === "/url") return url.searchParams.get("q") ?? href;
  } catch {
    // geçersiz adres
  }
  return href;
}

/** Takvim açıklamasını (HTML ya da düz metin) okunur düz metne çevirir. */
export function calendarText(html: string) {
  return decodeEntities(
    html
      .replace(/\r\n?/g, "\n")
      .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
      .replace(/<\s*br\s*\/?>/gi, "\n")
      .replace(/<\s*\/\s*(p|div|li|h[1-6]|ul|ol)\s*>/gi, "\n")
      .replace(/<\s*li[^>]*>/gi, "• ")
      // <a href="x">metin</a> → metin (x); metin zaten adresse yalnızca adres
      .replace(/<a\s[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi, (_, rawHref: string, inner: string) => {
        const href = unwrapGoogleUrl(decodeEntities(rawHref));
        const text = decodeEntities(inner.replace(/<[^>]*>/g, "")).trim();
        if (!/^https?:\/\//i.test(href)) return text;
        return !text || text === href || /^https?:\/\//i.test(text) ? href : `${text} (${href})`;
      })
      .replace(/<[^>]*>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Metni düz metin ve http(s) bağlantısı parçalarına ayırır. */
export function linkParts(text: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  let last = 0;
  const pattern = /https?:\/\/[^\s<>()"']+[^\s<>()"'.,;:!?]/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    const start = match.index;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: match[0], href: match[0] });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
