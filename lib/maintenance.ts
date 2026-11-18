// Bakım modu: metin sınırları ve bakım sayfasının HTML'i.
// Middleware'de ve paneldeki önizlemede aynı çıktı kullanılır; bu yüzden sayfa dış bağımlılık içermez.

export const MAINTENANCE_TITLE_MAX = 80;
export const MAINTENANCE_MESSAGE_MAX = 600;

/** Panelde değişikliğin ziyaretçilere yansıma süresi (middleware önbelleği). */
export const MAINTENANCE_CACHE_SECONDS = 15;

export interface MaintenanceContent {
  title: string;
  message: string;
}

export interface MaintenanceState extends MaintenanceContent {
  enabled: boolean;
}

export const MAINTENANCE_DEFAULTS: MaintenanceContent = {
  title: "Kısa bir bakımdayız",
  message: "Sitemizi daha iyi hale getirmek için kısa bir çalışma yapıyoruz. En kısa sürede yeniden yayında olacağız, anlayışınız için teşekkür ederiz.",
};

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const STYLES = `
:root{color-scheme:light dark;--bg:#f8f9fc;--fg:#13182a;--muted:#585d74;--line:#dfe2ec;--accent:#1f274b}
@media (prefers-color-scheme:dark){:root{--bg:#0a0c15;--fg:#f3f4fa;--muted:#a0a6ba;--line:#222635;--accent:#94a6f0}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
main{display:flex;min-height:100vh;min-height:100svh;flex-direction:column;align-items:center;justify-content:center;padding:48px 24px;text-align:center}
.chart{display:flex;align-items:flex-end;justify-content:center;gap:6px;height:72px;padding:0 10px;border-bottom:1px solid var(--line)}
.chart i{display:block;width:12px;border-radius:3px 3px 0 0;background:var(--accent);transform-origin:bottom;animation:pulse 1.6s ease-in-out infinite alternate}
@keyframes pulse{from{opacity:.4;transform:scaleY(.55)}to{opacity:1;transform:scaleY(1)}}
.kicker{margin:28px 0 0;color:var(--muted);font:600 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase}
h1{max-width:20ch;margin:12px 0 0;font-family:ui-serif,Georgia,"Times New Roman",serif;font-size:clamp(2.1rem,6vw,3.4rem);font-weight:400;letter-spacing:-.02em;line-height:1.1;overflow-wrap:anywhere}
.message{max-width:36rem;margin:18px 0 0;color:var(--muted);font-size:1.0625rem;line-height:1.7;overflow-wrap:anywhere;white-space:pre-line}
.org{margin:40px 0 0;color:var(--muted);font-size:.8125rem}
@media (prefers-reduced-motion:reduce){.chart i{animation:none}}
`;

/** Bakım sayfasının tam HTML belgesi. Paneldeki metinler kaçışlanarak yerleştirilir. */
export function renderMaintenancePage({ title, message }: MaintenanceContent) {
  // Çan eğrisi biçiminde histogram: topluluğun istatistik temasına gönderme
  const bars = [14, 30, 54, 80, 100, 80, 54, 30, 14].map((height, index) => `<i style="height:${height}%;animation-delay:${index * 120}ms"></i>`).join("");

  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)} · İstatistik Topluluğu</title>
<link rel="icon" href="/favicon.ico">
<style>${STYLES}</style>
</head>
<body>
<main>
<div class="chart" aria-hidden="true">${bars}</div>
<p class="kicker">Bakım çalışması</p>
<h1>${escapeHtml(title)}</h1>
<p class="message">${escapeHtml(message)}</p>
<p class="org">İstanbul Ticaret Üniversitesi İstatistik Topluluğu</p>
</main>
</body>
</html>`;
}
