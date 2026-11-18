// Etkinlik görsellerini herkese açık sayfalar için okur (etiketli önbellek; panel işlemleri yeniler).
import { EVENT_MEDIA_TAG, type EventPhoto, type StoredImage } from "@/lib/event-media";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

export interface EventMediaSummary {
  uid: string;
  title: string;
  startsAt: string;
  poster: StoredImage | null;
  /** Kartlarda gösterilecek görsel: afiş, yoksa ilk fotoğraf */
  cover: StoredImage | null;
  firstPhoto: StoredImage | null;
  photoCount: number;
}

export interface EventMediaDetail {
  uid: string;
  title: string;
  startsAt: string;
  poster: StoredImage | null;
  photos: EventPhoto[];
}

const poster = (row: { poster_path: string | null; poster_width: number | null; poster_height: number | null }): StoredImage | null =>
  row.poster_path && row.poster_width && row.poster_height ? { path: row.poster_path, width: row.poster_width, height: row.poster_height } : null;

/** Tüm etkinliklerin görsel özeti (takvim kimliğine göre). */
export async function getEventMediaIndex(): Promise<Map<string, EventMediaSummary>> {
  const index = new Map<string, EventMediaSummary>();
  if (!isSupabaseConfigured()) return index;
  const { data, error } = await createPublicClient({ tags: [EVENT_MEDIA_TAG] })
    .from("event_media")
    .select("event_uid, title, starts_at, poster_path, poster_width, poster_height, photo_count:event_photos(count), first_photo:event_photos(path, width, height)")
    .order("position", { referencedTable: "first_photo" })
    .order("created_at", { referencedTable: "first_photo" })
    .limit(1, { referencedTable: "first_photo" });
  if (error) {
    console.error("Etkinlik görselleri okunamadı:", error.message);
    return index;
  }
  for (const row of data ?? []) {
    const firstRow = row.first_photo?.[0] ?? null;
    const first = firstRow ? { path: firstRow.path, width: firstRow.width, height: firstRow.height } : null;
    const own = poster(row);
    index.set(row.event_uid, {
      uid: row.event_uid,
      title: row.title,
      startsAt: row.starts_at,
      poster: own,
      cover: own ?? first,
      firstPhoto: first,
      photoCount: row.photo_count?.[0]?.count ?? 0,
    });
  }
  return index;
}

/** Tek etkinliğin afişi ve fotoğrafları. */
export async function getEventMedia(uid: string): Promise<EventMediaDetail | null> {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createPublicClient({ tags: [EVENT_MEDIA_TAG] })
    .from("event_media")
    .select("event_uid, title, starts_at, poster_path, poster_width, poster_height, event_photos(id, path, width, height, position, created_at)")
    .eq("event_uid", uid)
    .order("position", { referencedTable: "event_photos" })
    .order("created_at", { referencedTable: "event_photos" })
    .maybeSingle();
  if (error) {
    console.error("Etkinlik görselleri okunamadı:", error.message);
    return null;
  }
  if (!data) return null;
  return {
    uid: data.event_uid,
    title: data.title,
    startsAt: data.starts_at,
    poster: poster(data),
    photos: (data.event_photos ?? []).map((photo) => ({ id: photo.id, path: photo.path, width: photo.width, height: photo.height })),
  };
}
