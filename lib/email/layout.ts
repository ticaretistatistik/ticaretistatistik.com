// Tüm e-postaların ortak çerçevesi. E-posta istemcileri harici CSS okumadığı için tablo düzeni ve satır içi stil kullanılır.
import { LEGAL } from "@/lib/legal";
import { SITE_URL } from "@/lib/site";

/** Logo ve site içi bağlantılar için adres: Vercel'de üretim alan adı (özel alan adı bağlanınca o olur). */
export const EMAIL_BASE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : SITE_URL;

export const EMAIL_FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
export const EMAIL_COLORS = { navy: "#1f274b", link: "#364ba1", tint: "#94a6f0", soft: "#f3f5fd", line: "#e4e7f2", text: "#2b3042", muted: "#6b7185" };

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

export interface EmailButton {
  label: string;
  url: string;
}

interface EmailLayout {
  heading: string;
  /** Gelen kutusunda konunun yanında görünen kısa metin. */
  preheader: string;
  /** Güvenli (kaçışlanmış) HTML. */
  content: string;
  button?: EmailButton | null;
  /** Düğmenin altındaki güvenli HTML. */
  after?: string;
  /** Alt bilgide e-postanın neden geldiği (güvenli HTML). */
  reason: string;
  baseUrl?: string;
}

function renderButton({ label, url }: EmailButton) {
  const href = escapeHtml(url);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 12px"><tr><td bgcolor="${EMAIL_COLORS.navy}" style="border-radius:10px">
<a href="${href}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${EMAIL_FONT};font-size:16px;font-weight:600;line-height:1.2;color:#ffffff;text-decoration:none;border-radius:10px">${escapeHtml(label)}</a>
</td></tr></table>
<p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:${EMAIL_COLORS.muted}">Düğme çalışmıyorsa: <a href="${href}" target="_blank" style="color:${EMAIL_COLORS.link};word-break:break-all">${href}</a></p>`;
}

export function renderEmailLayout({ heading, preheader, content, button, after = "", reason, baseUrl = EMAIL_BASE_URL }: EmailLayout) {
  const { navy, link, tint, line, text, muted } = EMAIL_COLORS;
  const base = escapeHtml(baseUrl);
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(heading)}</title>
<style>@media (max-width:600px){.govde{padding:28px 22px!important}.bant{padding:22px!important}.dis{padding:0!important}.kart{border-radius:0!important}}</style>
</head>
<body style="margin:0;padding:0;background:#eef0f7;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eef0f7"><tr><td class="dis" align="center" style="padding:32px 16px">
<table role="presentation" class="kart" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:${EMAIL_FONT};color:${text}">
<tr><td class="bant" bgcolor="${navy}" style="padding:26px 40px;border-bottom:4px solid ${tint}">
<a href="${base}" target="_blank" style="color:#ffffff;font-size:18px;font-weight:600;text-decoration:none"><img src="${base}/img/logo-beyaz.png" width="119" height="54" alt="İstatistik Topluluğu" style="display:block;border:0"></a>
</td></tr>
<tr><td class="govde" style="padding:40px;font-size:16px;line-height:1.65;overflow-wrap:anywhere">
<h1 style="margin:0 0 20px;font-size:26px;line-height:1.3;font-weight:700;letter-spacing:-0.01em;color:${navy}">${escapeHtml(heading)}</h1>
${content}
${button ? renderButton(button) : ""}
${after}
</td></tr>
<tr><td class="govde" style="padding:24px 40px 28px;border-top:1px solid ${line};font-size:12px;line-height:1.6;color:${muted}">
<p style="margin:0 0 6px;font-weight:600;color:${navy}">${escapeHtml(LEGAL.controller)}</p>
<p style="margin:0 0 10px"><a href="${base}" target="_blank" style="color:${link}">Web sitesi</a> &nbsp;·&nbsp; <a href="https://instagram.com/istatistikticaret" target="_blank" style="color:${link}">Instagram</a> &nbsp;·&nbsp; <a href="${base}/kvkk" target="_blank" style="color:${link}">KVKK</a></p>
<p style="margin:0">${reason}</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
