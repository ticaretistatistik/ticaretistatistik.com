// Katılım belgesi PDF'i (A4 yatay) ve ZIP üretimi — yalnızca tarayıcıda çalışır.
import fontkit from "@pdf-lib/fontkit";
import { zipSync } from "fflate";
import { LineCapStyle, PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { slugify } from "@/lib/slug";
import type { CertificateLayout, Signer } from "./template";

const W = 841.89;
const H = 595.28;

const hex = (value: string) => rgb(parseInt(value.slice(1, 3), 16) / 255, parseInt(value.slice(3, 5), 16) / 255, parseInt(value.slice(5, 7), 16) / 255);
const NAVY = hex("#1F274B");
const ACCENT = hex("#94A6F0");
const MUTED = hex("#5B6386");
const PAPER = hex("#FBFAF6");
const RULE = hex("#D9DEEF");
const WHITE = rgb(1, 1, 1);

// Logodaki işaret (components/brand/brand-mark.tsx ile aynı oranlar; disk yarıçapına göre)
const MARK_NODES: [number, number][] = [
  [-0.874, 0.478],
  [-0.511, 0.159],
  [-0.274, -0.293],
  [0.13, -0.536],
  [0.519, -0.856],
];

export interface CertificateAssets {
  serif: ArrayBuffer;
  sans: ArrayBuffer;
  sansBold: ArrayBuffer;
  logo: ArrayBuffer;
}

let assetsPromise: Promise<CertificateAssets> | null = null;

/** Yazı tipleri ve logo bir kez indirilir. */
export function loadAssets() {
  const get = (url: string) =>
    fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${url} yüklenemedi`);
      return response.arrayBuffer();
    });
  assetsPromise ??= Promise.all([
    get("/fonts/belge/Fraunces-Regular.ttf"),
    get("/fonts/belge/Inter-Regular.ttf"),
    get("/fonts/belge/Inter-SemiBold.ttf"),
    get("/img/logo-lacivert.png"),
  ]).then(([serif, sans, sansBold, logo]) => ({ serif, sans, sansBold, logo }));
  assetsPromise.catch(() => {
    assetsPromise = null;
  });
  return assetsPromise;
}

export interface CertificateContent {
  layout: CertificateLayout;
  kicker: string;
  title: string;
  intro: string;
  name: string;
  body: string;
  number: string | null;
  signers: Signer[];
  eventName: string;
}

interface Fonts {
  serif: PDFFont;
  sans: PDFFont;
  bold: PDFFont;
}

/** Harf aralıklı metin (pdf-lib doğrudan desteklemediği için harf harf çizilir). */
function trackedWidth(text: string, font: PDFFont, size: number, tracking: number) {
  return Array.from(text).reduce((sum, char) => sum + font.widthOfTextAtSize(char, size) + tracking, 0) - (text ? tracking : 0);
}
function drawTracked(page: PDFPage, text: string, x: number, y: number, font: PDFFont, size: number, tracking: number, color = MUTED) {
  let cursor = x;
  for (const char of Array.from(text)) {
    page.drawText(char, { x: cursor, y, size, font, color });
    cursor += font.widthOfTextAtSize(char, size) + tracking;
  }
}

/** Metni kelime kelime satırlara böler (elle yazılmış satır sonları korunur). */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !line) line = candidate;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Uzun adlar sığana kadar küçültülür. */
function fitSize(text: string, font: PDFFont, maxSize: number, minSize: number, maxWidth: number) {
  let size = maxSize;
  while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) size -= 0.5;
  return size;
}

/** Logodaki işaret: sağ alt çeyreği kesik disk + yükselen çizgi + halka düğümler. */
function drawMark(page: PDFPage, cx: number, cy: number, r: number, disc: ReturnType<typeof rgb>, line: ReturnType<typeof rgb>, weight = 0.06, opacity = 1) {
  page.drawSvgPath("M0 0 L0 1 A1 1 0 1 1 1 0 Z", { x: cx, y: cy, scale: r, color: disc, opacity });
  const path = MARK_NODES.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join(" ");
  page.drawSvgPath(path, { x: cx, y: cy, scale: r, borderColor: line, borderWidth: weight, borderOpacity: opacity, borderLineCap: LineCapStyle.Round });
  for (const [x, y] of MARK_NODES) {
    page.drawCircle({ x: cx + x * r, y: cy - y * r, size: weight * 2.1 * r, color: line, opacity });
    page.drawCircle({ x: cx + x * r, y: cy - y * r, size: weight * 1.05 * r, color: disc, opacity });
  }
}

function drawSigners(page: PDFPage, fonts: Fonts, signers: Signer[], left: number, width: number, baseline: number, centered: boolean) {
  const list = signers.filter((signer) => signer.name.trim() || signer.title.trim());
  if (!list.length) return;
  const column = width / list.length;
  list.forEach((signer, index) => {
    const lineWidth = Math.min(170, column - 24);
    const x = centered ? left + column * index + (column - lineWidth) / 2 : left + column * index;
    page.drawLine({ start: { x, y: baseline }, end: { x: x + lineWidth, y: baseline }, thickness: 0.8, color: NAVY });
    const nameSize = fitSize(signer.name, fonts.bold, 10.5, 8, lineWidth);
    const titleSize = fitSize(signer.title, fonts.sans, 9, 7, lineWidth);
    const nameX = centered ? x + (lineWidth - fonts.bold.widthOfTextAtSize(signer.name, nameSize)) / 2 : x;
    const titleX = centered ? x + (lineWidth - fonts.sans.widthOfTextAtSize(signer.title, titleSize)) / 2 : x;
    page.drawText(signer.name, { x: nameX, y: baseline - 16, size: nameSize, font: fonts.bold, color: NAVY });
    page.drawText(signer.title, { x: titleX, y: baseline - 29, size: titleSize, font: fonts.sans, color: MUTED });
  });
}

/** Lacivert şerit: solda logo işaretli şerit, sağda sola hizalı metin. */
function drawStripe(page: PDFPage, fonts: Fonts, logo: PDFImage, content: CertificateContent) {
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  const band = 214;
  page.drawRectangle({ x: 0, y: 0, width: band, height: H, color: NAVY });
  for (let x = 18; x < band - 6; x += 14) for (let y = H - 18; y > H - 210; y -= 14) page.drawCircle({ x, y, size: 0.9, color: ACCENT, opacity: 0.22 });
  drawMark(page, band / 2 + 6, 318, 62, WHITE, NAVY);
  const label = (text: string, y: number) => drawTracked(page, text, (band - trackedWidth(text, fonts.bold, 10, 2.2)) / 2, y, fonts.bold, 10, 2.2, WHITE);
  label("İSTATİSTİK", 214);
  label("TOPLULUĞU", 199);
  const site = "ticaretistatistik.com";
  page.drawText(site, { x: (band - fonts.sans.widthOfTextAtSize(site, 8)) / 2, y: 34, size: 8, font: fonts.sans, color: ACCENT });

  const x0 = band + 58;
  const width = W - x0 - 58;
  const logoWidth = 118;
  const logoHeight = (logo.height / logo.width) * logoWidth;
  page.drawImage(logo, { x: x0, y: H - 52 - logoHeight, width: logoWidth, height: logoHeight });

  let y = H - 152;
  const kicker = content.kicker.toLocaleUpperCase("tr");
  drawTracked(page, kicker, x0, y, fonts.bold, 8.5, 1.6, MUTED);
  y -= 46;
  page.drawText(content.title, { x: x0, y, size: fitSize(content.title, fonts.serif, 42, 26, width), font: fonts.serif, color: NAVY });
  y -= 18;
  page.drawRectangle({ x: x0, y, width: 44, height: 3, color: ACCENT });
  y -= 40;
  if (content.intro) page.drawText(content.intro, { x: x0, y, size: 12, font: fonts.sans, color: MUTED });
  y -= 42;
  page.drawText(content.name, { x: x0, y, size: fitSize(content.name, fonts.serif, 34, 18, width), font: fonts.serif, color: NAVY });
  y -= 14;
  page.drawLine({ start: { x: x0, y }, end: { x: x0 + width, y }, thickness: 0.8, color: RULE });
  y -= 30;
  for (const line of wrap(content.body, fonts.sans, 12, width).slice(0, 6)) {
    page.drawText(line, { x: x0, y, size: 12, font: fonts.sans, color: MUTED });
    y -= 18;
  }

  drawSigners(page, fonts, content.signers, x0, width, 100, false);
  if (content.number) {
    const text = `Belge no: ${content.number}`;
    page.drawText(text, { x: x0 + width - fonts.sans.widthOfTextAtSize(text, 8), y: 34, size: 8, font: fonts.sans, color: MUTED });
  }
}

/** Çerçeve: lacivert çift çerçeve, ortalanmış metin, köşede soluk işaret. */
function drawFrame(page: PDFPage, fonts: Fonts, logo: PDFImage, content: CertificateContent) {
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  // Soluk işaret sağ alt köşede, iç çerçevenin içinde
  drawMark(page, W - 128, 128, 84, NAVY, PAPER, 0.06, 0.04);
  page.drawRectangle({ x: 22, y: 22, width: W - 44, height: H - 44, borderColor: NAVY, borderWidth: 2.5 });
  page.drawRectangle({ x: 31, y: 31, width: W - 62, height: H - 62, borderColor: ACCENT, borderWidth: 0.8 });
  const center = (text: string, font: PDFFont, size: number) => (W - font.widthOfTextAtSize(text, size)) / 2;

  const logoWidth = 132;
  const logoHeight = (logo.height / logo.width) * logoWidth;
  page.drawImage(logo, { x: (W - logoWidth) / 2, y: H - 62 - logoHeight, width: logoWidth, height: logoHeight });

  const width = 600;
  let y = H - 166;
  const kicker = content.kicker.toLocaleUpperCase("tr");
  drawTracked(page, kicker, (W - trackedWidth(kicker, fonts.bold, 8.5, 1.6)) / 2, y, fonts.bold, 8.5, 1.6, MUTED);
  y -= 50;
  const titleSize = fitSize(content.title, fonts.serif, 44, 26, width);
  page.drawText(content.title, { x: center(content.title, fonts.serif, titleSize), y, size: titleSize, font: fonts.serif, color: NAVY });
  y -= 18;
  page.drawRectangle({ x: (W - 44) / 2, y, width: 44, height: 3, color: ACCENT });
  y -= 36;
  if (content.intro) page.drawText(content.intro, { x: center(content.intro, fonts.sans, 12), y, size: 12, font: fonts.sans, color: MUTED });
  y -= 44;
  const nameSize = fitSize(content.name, fonts.serif, 36, 18, width);
  page.drawText(content.name, { x: center(content.name, fonts.serif, nameSize), y, size: nameSize, font: fonts.serif, color: NAVY });
  y -= 30;
  for (const line of wrap(content.body, fonts.sans, 12, 560).slice(0, 5)) {
    page.drawText(line, { x: center(line, fonts.sans, 12), y, size: 12, font: fonts.sans, color: MUTED });
    y -= 18;
  }

  drawSigners(page, fonts, content.signers, 110, W - 220, 112, true);
  if (content.number) {
    const text = `Belge no: ${content.number}`;
    page.drawText(text, { x: center(text, fonts.sans, 8), y: 44, size: 8, font: fonts.sans, color: MUTED });
  }
}

/** Tek bir katılım belgesi PDF'i üretir. */
export async function renderCertificate(assets: CertificateAssets, content: CertificateContent) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Yazı tipleri public/fonts/belge içinde Türkçe/Latin harflerle önceden küçültüldü (fontTools);
  // pdf-lib'in kendi küçültmesi Inter'de harfleri düşürdüğü için olduğu gibi gömülür.
  const [serif, sans, bold, logo] = await Promise.all([
    pdf.embedFont(assets.serif, { subset: false }),
    pdf.embedFont(assets.sans, { subset: false }),
    pdf.embedFont(assets.sansBold, { subset: false }),
    pdf.embedPng(assets.logo),
  ]);
  const page = pdf.addPage([W, H]);
  const fonts = { serif, sans, bold };
  if (content.layout === "cerceve") drawFrame(page, fonts, logo, content);
  else drawStripe(page, fonts, logo, content);

  pdf.setTitle(`${content.title} — ${content.name}`);
  pdf.setSubject(content.eventName || content.title);
  pdf.setAuthor("İstanbul Ticaret Üniversitesi İstatistik Topluluğu");
  pdf.setCreator("ticaretistatistik.com");
  pdf.setProducer("ticaretistatistik.com");
  return pdf.save();
}

/** Dosya adı: 001-ayse-yilmaz.pdf */
export function certificateFileName(index: number, name: string, total: number) {
  const width = Math.max(3, String(total).length);
  return `${String(index + 1).padStart(width, "0")}-${slugify(name) || "katilimci"}.pdf`;
}

/** PDF'leri sıkıştırmadan ZIP'e koyar (PDF'ler zaten sıkıştırılmış). */
export function zipFiles(files: Record<string, Uint8Array>) {
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, data]) => [name, [data, { level: 0 }]])));
}
