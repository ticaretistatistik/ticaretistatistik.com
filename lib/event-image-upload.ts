// Etkinlik görsellerini tarayıcıda küçültüp depoya yükler (yalnızca istemcide kullanılır).
//
// Telefon fotoğrafları 3–10 MB olur; yüklemeden önce en uzun kenarı sınırlanıp WebP'ye
// (desteklenmiyorsa JPEG'e) çevrilir ve kartlar/galeri için küçük bir kopya üretilir.
// Yeniden kodlama, fotoğraftaki konum (GPS) dahil tüm EXIF bilgisini de siler.
import { eventFolder, thumbPath, type StoredImage } from "@/lib/event-media";
import { createClient } from "@/lib/supabase/client";

export const MAX_SOURCE_BYTES = 40 * 1024 * 1024;

export const POSTER_SIZES = { full: 1600, thumb: 800, quality: 0.86 };
export const PHOTO_SIZES = { full: 2000, thumb: 640, quality: 0.82 };

interface Encoded {
  blob: Blob;
  width: number;
  height: number;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    image.src = url;
  });
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Görseli en uzun kenarı `maxEdge` olacak şekilde çizer ve kodlar (tarayıcı EXIF yönünü uygular). */
async function encode(image: HTMLImageElement, maxEdge: number, quality: number, type: "image/webp" | "image/jpeg"): Promise<Encoded | null> {
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  if (type === "image/jpeg") {
    // JPEG saydamlığı desteklemez; saydam PNG'ler siyah yerine beyaz zeminde kalsın
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  const blob = await toBlob(canvas, type, quality);
  canvas.width = canvas.height = 0;
  return blob && blob.type === type ? { blob, width, height } : null;
}

export interface PreparedImage {
  full: Encoded;
  thumb: Encoded;
  extension: "webp" | "jpg";
  contentType: "image/webp" | "image/jpeg";
}

/** Yüklemeye hazır ana görsel + küçük kopya. */
export async function prepareImage(file: File, sizes: { full: number; thumb: number; quality: number }): Promise<PreparedImage> {
  if (file.size > MAX_SOURCE_BYTES) throw new Error("Görsel en fazla 40 MB olabilir.");
  let image: HTMLImageElement;
  try {
    image = await loadImage(file);
  } catch {
    throw new Error("Bu görsel açılamadı. JPG, PNG ya da WebP olduğundan emin ol (iPhone HEIC fotoğraflarını JPG olarak paylaş).");
  }
  for (const [contentType, extension] of [
    ["image/webp", "webp"],
    ["image/jpeg", "jpg"],
  ] as const) {
    const full = await encode(image, sizes.full, sizes.quality, contentType);
    if (!full) continue;
    const thumb = await encode(image, sizes.thumb, Math.min(0.78, sizes.quality), contentType);
    if (thumb) return { full, thumb, extension, contentType };
  }
  throw new Error("Görsel dönüştürülemedi.");
}

function randomName() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `${Date.now().toString(36)}-${Array.from(bytes, (byte) => byte.toString(36).padStart(2, "0")).join("").slice(0, 10)}`;
}

/** Hazırlanan görseli (ana + küçük kopya) etkinliğin klasörüne yükler. */
export async function uploadPrepared(uid: string, prepared: PreparedImage): Promise<StoredImage> {
  const supabase = createClient();
  const path = `${eventFolder(uid)}/${randomName()}.${prepared.extension}`;
  // Supabase CDN'i (ücretsiz plan) silinen dosyayı önbellek süresi dolana kadar sunmaya devam eder;
  // kaldırılması istenen bir fotoğraf en geç 1 saat içinde erişilemez olsun diye süre kısa tutulur.
  const options = { contentType: prepared.contentType, cacheControl: "3600", upsert: false };
  const main = await supabase.storage.from("media").upload(path, prepared.full.blob, options);
  if (main.error) throw new Error(`Yüklenemedi: ${main.error.message}`);
  const small = await supabase.storage.from("media").upload(thumbPath(path), prepared.thumb.blob, options);
  if (small.error) {
    await supabase.storage.from("media").remove([path]);
    throw new Error(`Yüklenemedi: ${small.error.message}`);
  }
  return { path, width: prepared.full.width, height: prepared.full.height };
}

/** Kaydı başarısız olan yüklemeleri depodan geri alır. */
export async function discardUploads(images: StoredImage[]) {
  if (!images.length) return;
  await createClient()
    .storage.from("media")
    .remove(images.flatMap((image) => [image.path, thumbPath(image.path)]));
}
