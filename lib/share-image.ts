// Proje paylaşım görseli: Instagram gönderisi (1080×1350, 4:5) ve hikâyesi (1080×1920, 9:16).
// Tarayıcıda canvas ile çizilir; sitenin renkleri, logosu ve yazı tipleri (Fraunces, Inter) kullanılır.
// Metin uzunluğu ne olursa olsun düzen sığar: başlık küçülür, özet kısalır, gerekirse kapak küçülür.
// Hikâyede Instagram arayüzünün kapattığı üst ve alt bantlar boş bırakılır.
import { BRAND_NODES } from "@/components/brand/brand-mark";

export type ShareFormat = "post" | "story";
export type ShareTheme = "navy" | "light";
export type ShareTone = "live" | "progress" | "done" | "warn" | "muted";

export interface ShareProject {
  slug: string;
  title: string;
  summary: string;
  typeLabel: string;
  statusLabel: string;
  tone: ShareTone;
  isSurvey: boolean;
  /** Tam adres (QR kodun içeriği). */
  url: string;
  /** Görselde yazılan kısa adres (şemasız). */
  displayUrl: string;
  coverUrl: string | null;
  /** Kısa bilgiler, ör. "≈ 5 dk", "12 soru", "Son gün 30 Kas 2026". */
  facts: string[];
  members: { name: string; imageUrl: string | null }[];
  tags: string[];
}

export interface ShareOptions {
  format: ShareFormat;
  theme: ShareTheme;
  showQr: boolean;
  showCover: boolean;
}

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

const PALETTE = {
  navy: {
    top: "#1F274B",
    bottom: "#141A36",
    text: "#FFFFFF",
    muted: "rgba(255,255,255,0.74)",
    dots: "rgba(255,255,255,0.075)",
    pillBg: "#94A6F0",
    pillText: "#1F274B",
    outline: "rgba(255,255,255,0.32)",
    ring: "#1F274B",
    initialsBg: "#364BA1",
    logo: "/img/logo-beyaz.png",
    markDisc: "#94A6F0",
    markAlpha: 0.22,
    glow: "rgba(148,166,240,0.22)",
  },
  light: {
    top: "#F8F9FC",
    bottom: "#E1E6FA",
    text: "#1F274B",
    muted: "rgba(31,39,75,0.74)",
    dots: "rgba(31,39,75,0.07)",
    pillBg: "#1F274B",
    pillText: "#FFFFFF",
    outline: "rgba(31,39,75,0.3)",
    ring: "#F8F9FC",
    initialsBg: "#364BA1",
    logo: "/img/logo-lacivert.png",
    markDisc: "#364BA1",
    markAlpha: 0.1,
    glow: "rgba(148,166,240,0.35)",
  },
} as const;

const TONE_DOT: Record<ShareTone, string> = { live: "#34D399", progress: "#FBBF24", done: "#94A6F0", warn: "#F59E0B", muted: "#9CA3AF" };

/** Boyutlar biçime göre (gönderi / hikâye). */
const LAYOUT = {
  post: { margin: 84, top: 84, bottom: 84, logo: 92, pill: 26, title: [88, 56], titleLines: 4, summary: 34, summaryLines: 4, cover: [430, 280], qr: 232, cta: 34, small: 26 },
  // Hikâye: üstte ~250, altta ~330 piksel Instagram'ın düğmeleri ve yanıt kutusu altında kalır
  story: { margin: 84, top: 250, bottom: 330, logo: 100, pill: 28, title: [104, 64], titleLines: 5, summary: 38, summaryLines: 6, cover: [620, 380], qr: 300, cta: 38, small: 28 },
} as const;

// ---------------------------------------------------------------------------
// Varlıklar: görseller ve yazı tipleri (bir kez yüklenir)
// ---------------------------------------------------------------------------

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * github.com/<kullanıcı>.png, CORS izni olmayan bir yönlendirmeyle avatars.githubusercontent.com'a gider;
 * canvas'a çizilebilmesi için doğrudan izinli adres kullanılır.
 */
function corsFriendly(src: string) {
  const github = src.match(/^https:\/\/github\.com\/([A-Za-z0-9-]+)\.png(?:\?.*)?$/);
  return github ? `https://avatars.githubusercontent.com/${github[1]}?s=160` : src;
}

/** Görseli CORS'a uygun yükler; yüklenemezse null (canvas "kirlenmesin" diye çapraz kaynakta izin şart). */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  const url = new URL(corsFriendly(src), location.origin).toString();
  let promise = imageCache.get(url);
  if (!promise) {
    promise = new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = url;
    });
    imageCache.set(url, promise);
  }
  return promise;
}

export function fontFamilies() {
  const style = getComputedStyle(document.body);
  const inter = style.getPropertyValue("--font-inter").trim() || "Inter";
  const fraunces = style.getPropertyValue("--font-fraunces").trim() || "Georgia";
  return { sans: `${inter}, system-ui, sans-serif`, serif: `${fraunces}, Georgia, serif` };
}

export async function loadFonts(families: { sans: string; serif: string }, text: string) {
  // Türkçe harfler ayrı bir alt küme dosyasında (latin-ext); metnin kendisiyle yüklemek ikisini de getirir
  const sample = `${text} ÇĞİÖŞÜçğıöşü 0123456789 ·…`;
  await Promise.all([
    document.fonts.load(`400 40px ${families.sans}`, sample),
    document.fonts.load(`600 40px ${families.sans}`, sample),
    document.fonts.load(`400 80px ${families.serif}`, sample),
  ]).catch(() => undefined);
}

export async function qrImage(url: string, size: number) {
  const { default: QRCodeStyling } = await import("qr-code-styling");
  const data = Array.from(new TextEncoder().encode(url), (byte) => String.fromCharCode(byte)).join("");
  const qr = new QRCodeStyling({
    type: "canvas",
    width: size * 2,
    height: size * 2,
    data,
    margin: 0,
    qrOptions: { mode: "Byte", errorCorrectionLevel: "M" },
    dotsOptions: { type: "square", color: "#1F274B" },
    cornersSquareOptions: { color: "#1F274B" },
    cornersDotOptions: { color: "#1F274B" },
    backgroundOptions: { color: "#FFFFFF" },
  });
  const blob = await qr.getRawData("png");
  if (!(blob instanceof Blob)) return null;
  return createImageBitmap(blob);
}

// ---------------------------------------------------------------------------
// Metin yardımcıları
// ---------------------------------------------------------------------------

/** Metni genişliğe göre satırlara böler; satır sınırı aşılırsa son satır "…" ile biter. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number, breakAt?: RegExp): string[] {
  const tokens = breakAt ? text.split(breakAt).filter(Boolean) : text.split(/\s+/).filter(Boolean);
  const joiner = breakAt ? "" : " ";
  const lines: string[] = [];
  let current = "";
  const pushLong = (word: string) => {
    // Tek başına sığmayan kelimeyi harf harf böl
    let part = "";
    for (const char of word) {
      if (ctx.measureText(part + char).width > maxWidth && part) {
        lines.push(part);
        part = char;
      } else part += char;
    }
    return part;
  };
  for (const token of tokens) {
    const candidate = current ? current + joiner + token : token;
    if (ctx.measureText(candidate).width <= maxWidth) current = candidate;
    else {
      if (current) lines.push(current);
      current = ctx.measureText(token).width > maxWidth ? pushLong(token) : token;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.replace(/[\s,.;:–-]+$/, "")}…`;
  return kept;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

export function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number, family: string, spacing = "0px") {
  ctx.font = `${weight} ${size}px ${family}`;
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = spacing;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR") ?? "")
    .join("");
}

/** Logodaki beş düğümlü yükselen çizgiyi tüm görsele yayılan bir motif olarak çizer. */
function drawRisingLine(ctx: CanvasRenderingContext2D, W: number, H: number, color: string) {
  const xs = BRAND_NODES.map(([x]) => x);
  const ys = BRAND_NODES.map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const points = BRAND_NODES.map(([x, y]) => [-60 + ((x - minX) / (maxX - minX)) * (W + 120), H * 0.2 + ((y - minY) / (maxY - minY)) * H * 0.55] as const);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  for (const [x, y] of points) {
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** Görseli kutuya "cover" biçiminde (taşanı kırparak) yerleştirir; dikeyde üstten hizalar. */
export function drawCover(ctx: CanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, x: number, y: number, width: number, height: number, radius: number) {
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale;
  const sh = height / scale;
  const sx = (image.width - sw) / 2;
  ctx.save();
  roundRect(ctx, x, y, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, sx, 0, sw, sh, x, y, width, height);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Çizim
// ---------------------------------------------------------------------------

export async function renderShareImage(canvas: HTMLCanvasElement, project: ShareProject, options: ShareOptions) {
  const { width: W, height: H } = SHARE_SIZES[options.format];
  const L = LAYOUT[options.format];
  const P = PALETTE[options.theme];
  const families = fontFamilies();

  const [logo, cover, qr, avatars] = await Promise.all([
    loadImage(P.logo),
    options.showCover && project.coverUrl ? loadImage(project.coverUrl) : Promise.resolve(null),
    options.showQr ? qrImage(project.url, L.qr).catch(() => null) : Promise.resolve(null),
    Promise.all(project.members.slice(0, 4).map((member) => (member.imageUrl ? loadImage(member.imageUrl) : Promise.resolve(null)))),
    loadFonts(families, `${project.title} ${project.summary} ${project.facts.join(" ")} ${project.members.map((m) => m.name).join(" ")}`),
  ]);

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas desteklenmiyor.");
  ctx.textBaseline = "alphabetic";

  // Zemin: hafif dikey geçiş + nokta ızgara + köşede büyük, soluk marka işareti
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, P.top);
  gradient.addColorStop(1, P.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  // Sağ üstte yumuşak ışıma (sitedeki başlıkların arkasındaki gibi)
  const glow = ctx.createRadialGradient(W * 0.88, H * 0.08, 0, W * 0.88, H * 0.08, W * 0.75);
  glow.addColorStop(0, P.glow);
  glow.addColorStop(1, "rgba(148,166,240,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = P.dots;
  for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  // Logodaki yükselen çizgi, arka planda soluk bir grafik motifi olarak
  ctx.save();
  ctx.globalAlpha = P.markAlpha;
  drawRisingLine(ctx, W, H, P.markDisc);
  ctx.restore();

  const left = L.margin;
  const contentWidth = W - 2 * L.margin;

  // Üst satır: logo solda, tür ve durum etiketleri sağda
  const logoHeight = L.logo;
  if (logo) ctx.drawImage(logo, left, L.top, (logo.width / logo.height) * logoHeight, logoHeight);
  setFont(ctx, 600, L.pill, families.sans, "2px");
  const pillHeight = L.pill * 2;
  const typeText = project.typeLabel.toLocaleUpperCase("tr-TR");
  const statusText = project.statusLabel;
  const typeWidth = ctx.measureText(typeText).width + L.pill * 1.8;
  setFont(ctx, 600, L.pill, families.sans);
  const statusWidth = ctx.measureText(statusText).width + L.pill * 1.8 + L.pill * 0.9;
  const pillY = L.top + (logoHeight - pillHeight) / 2;
  // Dar alanda iki etiket logoyla çakışıyorsa logonun altına iner
  const pillsWidth = typeWidth + 14 + statusWidth;
  const logoRight = left + (logo ? (logo.width / logo.height) * logoHeight : 220);
  const pillsBelow = W - L.margin - pillsWidth < logoRight + 24;
  const pillsTop = pillsBelow ? L.top + logoHeight + 28 : pillY;
  let pillX = pillsBelow ? left : W - L.margin - pillsWidth;
  roundRect(ctx, pillX, pillsTop, typeWidth, pillHeight, pillHeight / 2);
  ctx.fillStyle = P.pillBg;
  ctx.fill();
  setFont(ctx, 600, L.pill, families.sans, "2px");
  ctx.fillStyle = P.pillText;
  ctx.fillText(typeText, pillX + L.pill * 0.9, pillsTop + pillHeight / 2 + L.pill * 0.36);
  pillX += typeWidth + 14;
  roundRect(ctx, pillX + 1, pillsTop + 1, statusWidth - 2, pillHeight - 2, pillHeight / 2);
  ctx.strokeStyle = P.outline;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = TONE_DOT[project.tone];
  ctx.beginPath();
  ctx.arc(pillX + L.pill * 0.95, pillsTop + pillHeight / 2, L.pill * 0.24, 0, Math.PI * 2);
  ctx.fill();
  setFont(ctx, 600, L.pill, families.sans);
  ctx.fillStyle = P.text;
  ctx.fillText(statusText, pillX + L.pill * 1.6, pillsTop + pillHeight / 2 + L.pill * 0.36);

  const contentTop = (pillsBelow ? pillsTop + pillHeight : L.top + logoHeight) + (options.format === "story" ? 72 : 56);

  // Alt bölüm: çağrı + adres + ekip (solda), QR kod (sağda)
  const qrCard = qr ? L.qr : 0;
  const footerTextWidth = contentWidth - (qr ? qrCard + 40 : 0);
  setFont(ctx, 400, L.small, families.sans);
  let urlLines = wrap(ctx, project.displayUrl, footerTextWidth, 2, /(?<=[/-])/);
  if (urlLines.at(-1)?.endsWith("…")) urlLines = ["ticaretistatistik.com/projeler"];
  const hasTeam = project.members.length > 0;
  const avatarSize = options.format === "story" ? 64 : 56;
  const footerTextHeight = L.cta * 1.2 + 12 + urlLines.length * L.small * 1.35 + (hasTeam ? 28 + avatarSize : 0);
  const footerHeight = Math.max(footerTextHeight, qrCard);
  const footerTop = H - L.bottom - footerHeight;

  // İçerik bloklarının boyutlarını sığana kadar küçült
  const available = footerTop - 56 - contentTop;
  let coverHeight = cover ? L.cover[0] : 0;
  let titleSize: number = L.title[0];
  let summaryLines: number = project.summary.trim() ? L.summaryLines : 0;
  const factsText = project.facts.join("   ·   ");
  const measure = () => {
    setFont(ctx, 400, titleSize, families.serif, "-0.5px");
    const titleLines = wrap(ctx, project.title, contentWidth, L.titleLines);
    setFont(ctx, 400, L.summary, families.sans);
    const summary = summaryLines ? wrap(ctx, project.summary, contentWidth, summaryLines) : [];
    setFont(ctx, 600, L.small + 2, families.sans);
    const facts = factsText ? wrap(ctx, factsText, contentWidth, 2) : [];
    const height =
      (coverHeight ? coverHeight + 52 : 0) +
      titleLines.length * titleSize * 1.06 +
      (summary.length ? 30 + summary.length * L.summary * 1.42 : 0) +
      (facts.length ? 30 + facts.length * (L.small + 2) * 1.4 : 0);
    return { titleLines, summary, facts, height };
  };
  let blocks = measure();
  while (blocks.height > available) {
    if (summaryLines > 2) summaryLines -= 1;
    else if (titleSize > L.title[1]) titleSize -= 4;
    else if (coverHeight > L.cover[1]) coverHeight = Math.max(L.cover[1], coverHeight - 40);
    else if (summaryLines > 0) summaryLines = 0;
    else if (coverHeight) coverHeight = 0;
    else break;
    blocks = measure();
  }

  // Kısa içerik dikeyde ortalanır; kapaklı uzun içerik üstten başlar
  let y = contentTop + Math.max(0, (available - blocks.height) / (coverHeight ? 2.5 : 2));
  if (coverHeight && cover) {
    drawCover(ctx, cover, left, y, contentWidth, coverHeight, 28);
    y += coverHeight + 52;
  }
  setFont(ctx, 400, titleSize, families.serif, "-0.5px");
  ctx.fillStyle = P.text;
  for (const line of blocks.titleLines) {
    y += titleSize * 1.06;
    ctx.fillText(line, left, y - titleSize * 0.22);
  }
  if (blocks.summary.length) {
    y += 30;
    setFont(ctx, 400, L.summary, families.sans);
    ctx.fillStyle = P.muted;
    for (const line of blocks.summary) {
      y += L.summary * 1.42;
      ctx.fillText(line, left, y - L.summary * 0.42);
    }
  }
  if (blocks.facts.length) {
    y += 30;
    setFont(ctx, 600, L.small + 2, families.sans);
    ctx.fillStyle = P.text;
    for (const line of blocks.facts) {
      y += (L.small + 2) * 1.4;
      ctx.fillText(line, left, y - (L.small + 2) * 0.4);
    }
  }

  // Alt bölümü çiz
  let fy = footerTop + (footerHeight - footerTextHeight) / 2;
  setFont(ctx, 600, L.cta, families.sans);
  ctx.fillStyle = P.text;
  fy += L.cta * 1.2;
  ctx.fillText(`${project.isSurvey ? "Ankete katıl" : "Projeyi incele"} →`, left, fy - L.cta * 0.25);
  fy += 12;
  setFont(ctx, 400, L.small, families.sans);
  ctx.fillStyle = P.muted;
  for (const line of urlLines) {
    fy += L.small * 1.35;
    ctx.fillText(line, left, fy - L.small * 0.35);
  }
  if (hasTeam) {
    fy += 28;
    const shown = project.members.slice(0, 4);
    // Baş harfler okunur kalsın diye az örtüşme
    const step = avatarSize - 6;
    shown.forEach((member, index) => {
      const cx = left + avatarSize / 2 + index * step;
      const cy = fy + avatarSize / 2;
      ctx.fillStyle = P.ring;
      ctx.beginPath();
      ctx.arc(cx, cy, avatarSize / 2 + 4, 0, Math.PI * 2);
      ctx.fill();
      const image = avatars[index];
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
      ctx.clip();
      if (image) drawCover(ctx, image, cx - avatarSize / 2, cy - avatarSize / 2, avatarSize, avatarSize, 0);
      else {
        ctx.fillStyle = P.initialsBg;
        ctx.fillRect(cx - avatarSize / 2, cy - avatarSize / 2, avatarSize, avatarSize);
        setFont(ctx, 600, avatarSize * 0.38, families.sans);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.fillText(initials(member.name), cx, cy + avatarSize * 0.13);
        ctx.textAlign = "left";
      }
      ctx.restore();
    });
    const textX = left + avatarSize + (shown.length - 1) * step + 20;
    const room = left + footerTextWidth - textX;
    const all = project.members.map((m) => m.name);
    setFont(ctx, 400, L.small, families.sans);
    ctx.fillStyle = P.muted;
    // Önce iki isim, sığmazsa tek isim + kalan sayısı
    const candidates = [
      all.length <= 2 ? all.join(" ve ") : `${all[0]}, ${all[1]} +${all.length - 2}`,
      all.length > 1 ? `${all[0]} +${all.length - 1}` : all[0],
    ];
    const nameLine = candidates.find((text) => ctx.measureText(text).width <= room) ?? wrap(ctx, candidates[1], room, 1)[0] ?? "";
    ctx.fillText(nameLine, textX, fy + avatarSize / 2 + L.small * 0.35);
  }
  if (qr) {
    const x = W - L.margin - qrCard;
    const yQr = footerTop + (footerHeight - qrCard) / 2;
    roundRect(ctx, x, yQr, qrCard, qrCard, 24);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    const pad = Math.round(qrCard * 0.09);
    ctx.drawImage(qr, x + pad, yQr + pad, qrCard - pad * 2, qrCard - pad * 2);
  }
}

/** Instagram açıklaması: başlık, özet, bilgiler, adres ve etiketler. */
export function shareCaption(project: ShareProject) {
  const toTag = (value: string) =>
    value
      .toLocaleLowerCase("tr-TR")
      .replace(/[^0-9a-zçğıöşü]+/g, "")
      .slice(0, 30);
  const tags = Array.from(new Set(["istatistik", "veribilimi", ...project.tags.map(toTag), "istanbulticaretuniversitesi"].filter(Boolean))).slice(0, 10);
  const parts = [project.title];
  if (project.summary.trim()) parts.push(project.summary.trim());
  if (project.facts.length) parts.push(project.facts.join(" · "));
  parts.push(`${project.isSurvey ? "Ankete katılmak için" : "Ayrıntılar için"} profilimizdeki bağlantıya dokun ya da ${project.displayUrl} adresine git.`);
  parts.push(tags.map((tag) => `#${tag}`).join(" "));
  return parts.join("\n\n");
}
