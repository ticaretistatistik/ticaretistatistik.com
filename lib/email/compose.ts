// Panelden yazılan e-posta: sınırlar, alıcı ayrıştırma ve şablon (sunucuda ve önizleme için tarayıcıda kullanılır)
export const EMAIL_RECIPIENTS_MAX = 50;
export const EMAIL_SUBJECT_MAX = 150;
export const EMAIL_BODY_MAX = 10_000;

const EMAIL_PATTERN = /^[^\s@<>"(),:;]+@[^\s@<>"(),:;]+\.[^\s@<>"(),:;]{2,}$/;

export const isEmailAddress = (value: string) => value.length <= 254 && EMAIL_PATTERN.test(value);

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

/** Virgül, noktalı virgül, boşluk ya da satırla ayrılmış adresler; yinelenenler bir kez alınır. */
export function parseRecipients(value: string) {
  const unique = new Map(value.split(/[\s,;]+/).filter(Boolean).map((address) => [address.toLowerCase(), address]));
  const addresses = [...unique.values()];
  return { valid: addresses.filter(isEmailAddress), invalid: addresses.filter((address) => !isEmailAddress(address)) };
}

/** Kaçışlanmış metin; http(s) adresleri bağlantı olur (sondaki noktalama bağlantıya katılmaz). */
function inlineHtml(value: string) {
  return value
    .split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])/)
    .map((part, index) => (index % 2 ? `<a href="${escapeHtml(part)}" style="color:#1e3a8a">${escapeHtml(part)}</a>` : escapeHtml(part)))
    .join("")
    .replace(/\n/g, "<br>");
}

export function renderComposedEmail({ subject, body }: { subject: string; body: string }) {
  const text = body.replace(/\r\n/g, "\n").trim();
  const paragraphs = text.split(/\n{2,}/).map((part) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${inlineHtml(part)}</p>`);
  const html = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
<tr><td style="overflow-wrap:anywhere">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#2563eb">İstatistik Topluluğu</p>
<h1 style="margin:0 0 18px;font-size:22px;line-height:1.3">${escapeHtml(subject)}</h1>
${paragraphs.join("\n")}
</td></tr></table></body></html>`;
  return { html, text };
}
