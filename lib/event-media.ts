// Etkinlik görselleri: yollar, adresler ve sınırlar (sunucu ve tarayıcı ortak).
import { slugify } from "@/lib/slug";

/** Depodaki bir görsel: ana dosya yolu ve boyutları (küçük kopya yoldan türetilir). */
export interface StoredImage {
  path: string;
  width: number;
  height: number;
}

export interface EventPhoto extends StoredImage {
  id: string;
}

export const EVENT_IMAGE_PATH = /^etkinlikler\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|jpg)$/;
export const MAX_EVENT_PHOTOS = 150;
export const EVENT_MEDIA_TAG = "event-media";

/** Etkinliğin depo klasörü: etkinlikler/<takvim-kimliği> */
export function eventFolder(uid: string) {
  return `etkinlikler/${(slugify(uid) || "etkinlik").slice(0, 48).replace(/-+$/g, "")}`;
}

/** Yol bu etkinliğin klasöründe, beklenen biçimde mi? */
export function isEventImagePath(uid: string, path: string) {
  return EVENT_IMAGE_PATH.test(path) && path.startsWith(`${eventFolder(uid)}/`) && !path.endsWith("-k.webp") && !path.endsWith("-k.jpg");
}

/** Küçük kopyanın yolu: foo.webp → foo-k.webp */
export function thumbPath(path: string) {
  return path.replace(/\.(webp|jpg)$/, "-k.$1");
}

/** Herkese açık `media` deposundaki dosyanın adresi. */
export function mediaUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}

/** Etkinlik sayfasının adresi (takvim kimliği adreste kodlanır). */
export function eventHref(uid: string) {
  return `/etkinlikler/${encodeURIComponent(uid)}`;
}
