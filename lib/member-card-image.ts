// Üyelik kartının indirilebilir PNG'si (1712×1080). Tarayıcıda canvas ile çizilir;
// ölçüler components/membership/member-card.tsx ile aynıdır (U = kart genişliğinin %1'i).
import { BRAND_NODES } from "@/components/brand/brand-mark";
import { cardPhotoUrl, dutyLines, memberNoLabel, termLabel, validUntilLabel, type MemberCardData } from "@/lib/membership";
import { drawCover, fontFamilies, loadFonts, loadImage, qrImage, roundRect, setFont, wrap } from "@/lib/share-image";
import { initials } from "@/lib/utils";

const W = 1712;
const H = 1080;
const U = W / 100;
const STUB_X = 68 * U;

const NAVY = "#1F274B";
const CREAM = "#F6EEDA";
const TINT = "#94A6F0";
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

/** Yuvarlak köşeli, koparma çizgisinde üst ve alt çentikli kart şekli. */
function cardPath(ctx: CanvasRenderingContext2D) {
  const radius = 4.5 * U;
  const notch = 2.2 * U;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(STUB_X - notch, 0);
  ctx.arc(STUB_X, 0, notch, Math.PI, 0, true);
  ctx.arcTo(W, 0, W, radius, radius);
  ctx.arcTo(W, H, W - radius, H, radius);
  ctx.lineTo(STUB_X + notch, H);
  ctx.arc(STUB_X, H, notch, 0, Math.PI, true);
  ctx.arcTo(0, H, 0, H - radius, radius);
  ctx.arcTo(0, 0, radius, 0, radius);
  ctx.closePath();
}

/** Logodaki sağ alt çeyreği kesik disk. */
function drawDisc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + radius);
  ctx.arc(x, y, radius, Math.PI / 2, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Logo işareti: disk ve içinden geçen beş düğümlü yükselen çizgi. */
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  drawDisc(ctx, x, y, radius, CREAM);
  const weight = 0.07 * radius;
  const points = BRAND_NODES.map(([nodeX, nodeY]) => [x + nodeX * radius, y + nodeY * radius] as const);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = weight;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([pointX, pointY], index) => (index ? ctx.lineTo(pointX, pointY) : ctx.moveTo(pointX, pointY)));
  ctx.stroke();
  for (const [pointX, pointY] of points) {
    for (const [size, color] of [[weight * 2.1, NAVY], [weight * 1.05, CREAM]] as const) {
      ctx.beginPath();
      ctx.arc(pointX, pointY, size, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
  return `${value.trimEnd()}…`;
}

export async function renderMemberCard(canvas: HTMLCanvasElement, card: MemberCardData, verifyUrl: string) {
  const families = fontFamilies();
  const [photo, qr] = await Promise.all([
    card.photoUrl ? loadImage(cardPhotoUrl(card.photoUrl)) : Promise.resolve(null),
    qrImage(verifyUrl, 300),
    loadFonts(families, `${card.fullName} ${card.department} ${card.classYear}`),
  ]);

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas desteklenmiyor.");

  ctx.save();
  cardPath(ctx);
  ctx.clip();
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, H);

  // Arka planda soluk marka diski
  ctx.globalAlpha = 0.07;
  drawDisc(ctx, 18 * U, 49.1 * U, 26 * U, CREAM);
  ctx.globalAlpha = 1;

  // Üst bilgi
  drawMark(ctx, 8.5 * U, 8 * U, 3.25 * U);
  setFont(ctx, 600, 3.1 * U, families.sans);
  ctx.fillStyle = CREAM;
  ctx.fillText("İstatistik Topluluğu", 14 * U, 7.6 * U);
  setFont(ctx, 400, 2.5 * U, families.sans);
  ctx.globalAlpha = 0.72;
  ctx.fillText("İstanbul Ticaret Üniversitesi", 14 * U, 10.9 * U);
  ctx.globalAlpha = 1;

  // Fotoğraf ya da baş harfler
  const photoX = 5 * U;
  const photoY = 18 * U;
  const photoSize = 19 * U;
  if (photo) drawCover(ctx, photo, photoX, photoY, photoSize, photoSize, 2.5 * U);
  else {
    roundRect(ctx, photoX, photoY, photoSize, photoSize, 2.5 * U);
    ctx.fillStyle = "#364BA1";
    ctx.fill();
    setFont(ctx, 600, 7 * U, families.sans);
    ctx.fillStyle = CREAM;
    ctx.textAlign = "center";
    ctx.fillText(initials(card.fullName), photoX + photoSize / 2, photoY + photoSize / 2 + 2.5 * U);
    ctx.textAlign = "left";
  }

  // Ad, bölüm
  const textX = 27 * U;
  const textWidth = 38 * U;
  setFont(ctx, 400, 5.4 * U, families.serif);
  ctx.fillStyle = CREAM;
  const nameLines = wrap(ctx, card.fullName, textWidth, 2);
  nameLines.forEach((line, index) => ctx.fillText(line, textX, 23 * U + index * 6 * U));
  setFont(ctx, 400, 2.8 * U, families.sans);
  ctx.globalAlpha = 0.8;
  ctx.fillText(ellipsize(ctx, card.department, textWidth), textX, 23 * U + nameLines.length * 6 * U);
  ctx.globalAlpha = 1;

  // Görev ve birim
  const duty = dutyLines(card.positionTitle, card.unit);
  setFont(ctx, 600, 3.4 * U, families.sans);
  ctx.fillStyle = TINT;
  ctx.fillText(ellipsize(ctx, duty.title, 59 * U), 5 * U, 42.3 * U);
  if (duty.subtitle) {
    setFont(ctx, 400, 2.7 * U, families.sans);
    ctx.fillStyle = CREAM;
    ctx.globalAlpha = 0.85;
    ctx.fillText(ellipsize(ctx, duty.subtitle, 59 * U), 5 * U, 46 * U);
    ctx.globalAlpha = 1;
  }

  // Alt bilgiler
  const columns = [
    { x: 5 * U, label: "DÖNEM", value: termLabel(card.validUntil) },
    { x: 27 * U, label: "SINIF", value: card.classYear },
  ];
  for (const { x, label, value } of columns) {
    setFont(ctx, 600, 2.3 * U, MONO, `${0.35 * U}px`);
    ctx.fillStyle = TINT;
    ctx.fillText(label, x, 52.6 * U);
    setFont(ctx, 600, 3.3 * U, families.sans);
    ctx.fillStyle = CREAM;
    ctx.fillText(value, x, 57.4 * U);
  }

  // Koçan
  ctx.fillStyle = CREAM;
  ctx.fillRect(STUB_X, 0, W - STUB_X, H);
  ctx.strokeStyle = "rgba(31,39,75,0.5)";
  ctx.lineWidth = 0.35 * U;
  ctx.setLineDash([1 * U, 1 * U]);
  ctx.beginPath();
  ctx.moveTo(STUB_X, 3 * U);
  ctx.lineTo(STUB_X, H - 3 * U);
  ctx.stroke();
  ctx.setLineDash([]);

  const stubCenter = 84 * U;
  ctx.textAlign = "center";
  ctx.fillStyle = NAVY;
  setFont(ctx, 600, 2.3 * U, MONO, `${0.35 * U}px`);
  ctx.fillText("ÜYE NO", stubCenter, 7.5 * U);
  setFont(ctx, 400, 6.4 * U, families.serif);
  ctx.fillText(memberNoLabel(card.memberNo), stubCenter, 14.2 * U);

  roundRect(ctx, 72 * U, 17.5 * U, 24 * U, 24 * U, 1.8 * U);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  if (qr) ctx.drawImage(qr, 73.8 * U, 19.3 * U, 20.4 * U, 20.4 * U);

  ctx.fillStyle = NAVY;
  setFont(ctx, 600, 2.3 * U, MONO, `${0.35 * U}px`);
  ctx.fillText("GEÇERLİLİK", stubCenter, 48 * U);
  setFont(ctx, 600, 3.3 * U, families.sans);
  ctx.fillText(validUntilLabel(card.validUntil), stubCenter, 52.8 * U);
  ctx.textAlign = "left";
  ctx.restore();
}

/** Kartı PNG olarak indirir. */
export async function downloadMemberCard(card: MemberCardData, verifyUrl: string) {
  const canvas = document.createElement("canvas");
  await renderMemberCard(canvas, card, verifyUrl);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Görsel oluşturulamadı.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `uyelik-karti-${memberNoLabel(card.memberNo)}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
