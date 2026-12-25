// Panelden yazılan e-posta: sınırlar, alıcı ayrıştırma ve Markdown → e-posta HTML'i (sunucuda ve önizleme için tarayıcıda kullanılır)
import { Marked } from "marked";
import { EMAIL_BASE_URL, EMAIL_COLORS, escapeHtml, renderEmailLayout, type EmailButton } from "./layout";

export const EMAIL_RECIPIENTS_MAX = 50;
export const EMAIL_SUBJECT_MAX = 150;
export const EMAIL_BODY_MAX = 10_000;
export const EMAIL_BUTTON_MAX = 60;
export const EMAIL_ATTACHMENTS_MAX = 5;
/** Tek istekteki eklerin toplamı; next.config.mjs → bodySizeLimit ile uyumlu olmalı. */
export const EMAIL_ATTACHMENTS_MAX_BYTES = 4_000_000;

const EMAIL_PATTERN = /^[^\s@<>"(),:;]+@[^\s@<>"(),:;]+\.[^\s@<>"(),:;]{2,}$/;

export const isEmailAddress = (value: string) => value.length <= 254 && EMAIL_PATTERN.test(value);

/** Virgül, noktalı virgül, boşluk ya da satırla ayrılmış adresler; yinelenenler bir kez alınır. */
export function parseRecipients(value: string) {
  const unique = new Map(value.split(/[\s,;]+/).filter(Boolean).map((address) => [address.toLowerCase(), address]));
  const addresses = [...unique.values()];
  return { valid: addresses.filter(isEmailAddress), invalid: addresses.filter((address) => !isEmailAddress(address)) };
}

/** Düğme adresi: "forms.gle/…" gibi protokolsüz adresi tamamlar; web adresi değilse null. */
export function parseButtonUrl(value: string): string | null {
  const input = value.trim();
  if (!input || /\s/.test(input)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(input) ? input : `https://${input}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Kişiye özel değerler (ad, tablo hücresi) metne eklenirken biçim ya da bağlantı sayılmasın (tüm ASCII noktalama kaçırılır). */
export const escapeMarkdown = (value: string) => value.replace(/[!-/:-@[-`{-~]/g, "\\$&");

export interface EmailContent {
  subject: string;
  body: string;
  button: EmailButton | null;
  replyTo?: string;
}

/** Formdan gelen konu, mesaj, düğme ve yanıt adresini doğrular; sorun varsa kullanıcıya gösterilecek metni döndürür. */
export function parseEmailContent(input: { subject: string; body: string; replyTo: string; buttonLabel: string; buttonUrl: string }): EmailContent | string {
  const subject = input.subject.replace(/\s+/g, " ").trim();
  const body = input.body.replace(/\r\n/g, "\n").trim();
  const replyTo = input.replyTo.trim();
  const label = input.buttonLabel.trim().slice(0, EMAIL_BUTTON_MAX);
  const url = parseButtonUrl(input.buttonUrl);
  if (!subject || !body) return "Konu ve mesajı doldur.";
  if (subject.length > EMAIL_SUBJECT_MAX || body.length > EMAIL_BODY_MAX) return "Konu ya da mesaj çok uzun.";
  if (replyTo && !isEmailAddress(replyTo)) return "Yanıt adresi geçerli değil.";
  if (input.buttonUrl.trim() && !url) return "Düğme bağlantısı geçerli değil.";
  if (Boolean(label) !== Boolean(url)) return "Düğme için hem yazı hem bağlantı gir ya da ikisini de boş bırak.";
  return { subject, body, button: url ? { label, url } : null, ...(replyTo && { replyTo }) };
}

/** Güvenli tam adres; site içi yollar tamamlanır, web ve e-posta dışındaki şemalar (javascript: gibi) null olur. */
function safeUrl(href: string, baseUrl: string) {
  try {
    const url = new URL(href, baseUrl);
    return /^(https?|mailto):$/.test(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function createMarkdown(baseUrl: string) {
  const { navy, link, tint, soft, line, muted } = EMAIL_COLORS;
  return new Marked({
    gfm: true,
    breaks: true,
    renderer: {
      // Ham HTML çalışmaz, metin olarak görünür
      html: ({ text }) => escapeHtml(text),
      paragraph({ tokens }) {
        return `<p style="margin:0 0 16px">${this.parser.parseInline(tokens)}</p>\n`;
      },
      heading({ tokens, depth }) {
        return `<h2 style="margin:28px 0 10px;font-size:${depth <= 2 ? 20 : 17}px;line-height:1.35;color:${navy}">${this.parser.parseInline(tokens)}</h2>\n`;
      },
      link({ href, tokens }) {
        const label = this.parser.parseInline(tokens);
        const url = safeUrl(href, baseUrl);
        return url ? `<a href="${escapeHtml(url)}" target="_blank" style="color:${link};font-weight:600;text-decoration:underline">${label}</a>` : label;
      },
      image({ href, text }) {
        const url = safeUrl(href, baseUrl);
        return url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(text)}" style="display:block;max-width:100%;height:auto;margin:8px 0;border:0;border-radius:10px">` : escapeHtml(text);
      },
      list({ ordered, start, items }) {
        const tag = ordered ? "ol" : "ul";
        const from = ordered && start !== 1 && start !== "" ? ` start="${start}"` : "";
        const content = items.map((item) => `<li style="margin:0 0 8px">${this.parser.parse(item.tokens).replace(/margin:0 0 16px/g, "margin:0")}</li>`).join("");
        return `<${tag}${from} style="margin:0 0 16px;padding-left:24px">${content}</${tag}>\n`;
      },
      blockquote({ tokens }) {
        return `<div style="margin:0 0 16px;padding:14px 18px 1px;background:${soft};border-left:4px solid ${tint}">${this.parser.parse(tokens)}</div>\n`;
      },
      hr: () => `<hr style="margin:28px 0;border:0;border-top:1px solid ${line}">\n`,
      code: ({ text }) => `<pre style="margin:0 0 16px;padding:14px;background:${soft};border-radius:8px;font-size:13px;white-space:pre-wrap">${escapeHtml(text)}</pre>\n`,
      codespan: ({ text }) => `<code style="padding:2px 5px;background:${soft};border-radius:4px;font-size:14px">${escapeHtml(text)}</code>`,
      table({ header, rows }) {
        const cell = (tag: "th" | "td", tokens: (typeof header)[number]["tokens"]) =>
          `<${tag} align="left" style="padding:9px 12px;border-bottom:1px solid ${line};${tag === "th" ? `color:${muted};font-size:13px` : ""}">${this.parser.parseInline(tokens)}</${tag}>`;
        const row = (tag: "th" | "td", cells: typeof header) => `<tr>${cells.map(({ tokens }) => cell(tag, tokens)).join("")}</tr>`;
        return `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;font-size:15px">${row("th", header)}${rows.map((cells) => row("td", cells)).join("")}</table>\n`;
      },
    },
  });
}

/** HTML göstermeyen istemciler için düz metin. */
function toPlainText(markdown: string, baseUrl: string) {
  const address = (href: string) => safeUrl(href, baseUrl) ?? "";
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\((\S+?)(?:\s+"[^"]*")?\)/g, (_match, label: string, href: string) => `${label} (${address(href)})`)
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*|~~/g, "")
    .replace(/\\([!-/:-@[-`{-~])/g, "$1")
    .trim();
}

export interface ComposedEmail {
  subject: string;
  /** Markdown */
  body: string;
  button?: EmailButton | null;
}

export function renderComposedEmail({ subject, body, button }: ComposedEmail, baseUrl = EMAIL_BASE_URL) {
  const plain = toPlainText(body, baseUrl);
  const html = renderEmailLayout({
    heading: subject,
    preheader: plain.replace(/\s+/g, " ").slice(0, 120),
    content: createMarkdown(baseUrl).parse(body, { async: false }),
    button,
    reason: "Bu e-posta İstatistik Topluluğu tarafından gönderildi. Bir daha almak istemiyorsan bu iletiyi yanıtlayarak bize yazabilirsin.",
    baseUrl,
  });
  return { html, text: [plain, button && `${button.label}: ${button.url}`, "—\nİstatistik Topluluğu"].filter(Boolean).join("\n\n") };
}
