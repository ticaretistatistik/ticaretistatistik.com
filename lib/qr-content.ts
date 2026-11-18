// QR kod içerikleri: bağlantı, düz metin, Wi‑Fi ve kişi kartı (vCard) metinlerini üretir.
// Telefon kameraları bu biçimleri tanır: Wi‑Fi kodu okutulunca ağa bağlanmayı, vCard kişiyi
// rehbere eklemeyi önerir. Özel karakterler biçimin kurallarına göre kaçırılır; aksi hâlde
// ör. şifresinde ";" olan bir ağ yanlış okunur.

export type QrContentType = "url" | "text" | "wifi" | "vcard";

export type WifiSecurity = "WPA" | "WEP" | "nopass";

export interface WifiData {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
}

export interface ContactData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  org: string;
  title: string;
  url: string;
}

export type ErrorCorrection = "L" | "M" | "Q" | "H";

/** Bayt kipinde, en büyük QR sürümünde (40) sığabilecek en fazla bayt. */
export const QR_CAPACITY: Record<ErrorCorrection, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

/** Şemasız yazılan adresin başına https:// ekler ("ticaretistatistik.com" → "https://…"). */
export function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");

export function wifiPayload({ ssid, password, security, hidden }: WifiData) {
  if (!ssid.trim()) return "";
  const parts = [`T:${security}`, `S:${escapeWifi(ssid)}`];
  if (security !== "nopass") parts.push(`P:${escapeWifi(password)}`);
  if (hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

const escapeVcard = (value: string) =>
  value
    .trim()
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");

export function vcardPayload(contact: ContactData) {
  const fullName = [contact.firstName, contact.lastName].map((part) => part.trim()).filter(Boolean).join(" ");
  if (!fullName && !contact.org.trim()) return "";
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${escapeVcard(contact.lastName)};${escapeVcard(contact.firstName)};;;`, `FN:${escapeVcard(fullName || contact.org)}`];
  const optional: [string, string][] = [
    ["ORG", contact.org],
    ["TITLE", contact.title],
    ["TEL;TYPE=CELL", contact.phone],
    ["EMAIL", contact.email],
    ["URL", contact.url ? normalizeUrl(contact.url) : ""],
  ];
  for (const [key, value] of optional) if (value.trim()) lines.push(`${key}:${escapeVcard(value)}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function qrPayload(type: QrContentType, values: { url: string; text: string; wifi: WifiData; contact: ContactData }) {
  switch (type) {
    case "url":
      return normalizeUrl(values.url);
    case "text":
      return values.text.trim() ? values.text : "";
    case "wifi":
      return wifiPayload(values.wifi);
    case "vcard":
      return vcardPayload(values.contact);
  }
}

export const utf8Length = (value: string) => new TextEncoder().encode(value).length;

/** WCAG göreli parlaklığı (#rrggbb). */
function luminance(hex: string) {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Okunabilirlik uyarısı: kontrast düşükse ya da kod zeminden açıksa (ters renk). */
export function colorWarning(foreground: string, background: string): string | null {
  const fg = luminance(foreground);
  const bg = luminance(background);
  const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  if (ratio < 3) return "Kod ile zemin arasındaki renk farkı az; bazı telefonlar kodu okuyamayabilir.";
  if (fg > bg) return "Açık renkli kod koyu zeminde bazı okuyucularda okunmaz; kodu zeminden koyu seçmek daha güvenli.";
  return null;
}
