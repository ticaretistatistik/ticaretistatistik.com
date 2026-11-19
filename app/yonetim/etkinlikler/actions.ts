"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getEvents } from "@/lib/calendar";
import { EVENT_MEDIA_TAG, MAX_EVENT_PHOTOS, isEventImagePath, thumbPath, type StoredImage } from "@/lib/event-media";
import { createClient } from "@/lib/supabase/server";

export type MediaResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): MediaResult => ({ ok: false, error });

async function staffClient() {
  const session = await requireRole(["admin", "editor"]);
  return session ? createClient() : null;
}

function validImage(uid: string, image: unknown): image is StoredImage {
  if (!image || typeof image !== "object") return false;
  const { path, width, height } = image as Record<string, unknown>;
  const size = (value: unknown) => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 10000;
  return typeof path === "string" && isEventImagePath(uid, path) && size(width) && size(height);
}

function refresh() {
  // Anında geçersiz kılar (Next 16'da revalidateTag eskiyi gösterip arkada yeniler)
  updateTag(EVENT_MEDIA_TAG);
  revalidatePath("/etkinlikler", "layout");
  revalidatePath("/arsiv");
  revalidatePath("/yonetim/etkinlikler", "layout");
}

async function removeFiles(supabase: Awaited<ReturnType<typeof createClient>>, paths: string[]) {
  if (!paths.length) return;
  const { error } = await supabase.storage.from("media").remove(paths.flatMap((path) => [path, thumbPath(path)]));
  if (error) console.error("Etkinlik görseli depodan silinemedi:", error.message);
}

/** Etkinliğin kaydı yoksa takvimden ad ve tarihle oluşturur; varsa bu bilgileri tazeler. */
async function ensureEvent(supabase: Awaited<ReturnType<typeof createClient>>, uid: string): Promise<string | null> {
  const event = (await getEvents()).find((item) => item.id === uid);
  if (event) {
    const { error } = await supabase
      .from("event_media")
      .upsert({ event_uid: uid, title: event.title.slice(0, 200) || "İsimsiz etkinlik", starts_at: event.rawDate.toISOString() }, { onConflict: "event_uid" });
    return error ? "Etkinlik kaydedilemedi." : null;
  }
  const { data } = await supabase.from("event_media").select("event_uid").eq("event_uid", uid).maybeSingle();
  return data ? null : "Etkinlik takvimde bulunamadı.";
}

/** Afişi ekler ya da değiştirir (eski dosyalar silinir). */
export async function setEventPoster(uid: string, image: StoredImage): Promise<MediaResult> {
  const supabase = await staffClient();
  if (!supabase) return fail("Bu işlem için yetkin yok.");
  if (typeof uid !== "string" || !validImage(uid, image)) return fail("Geçersiz görsel.");
  const problem = await ensureEvent(supabase, uid);
  if (problem) return fail(problem);
  const { data: before } = await supabase.from("event_media").select("poster_path").eq("event_uid", uid).single();
  const { error } = await supabase
    .from("event_media")
    .update({ poster_path: image.path, poster_width: image.width, poster_height: image.height })
    .eq("event_uid", uid);
  if (error) return fail("Afiş kaydedilemedi.");
  if (before?.poster_path && before.poster_path !== image.path) await removeFiles(supabase, [before.poster_path]);
  refresh();
  return { ok: true };
}

export async function removeEventPoster(uid: string): Promise<MediaResult> {
  const supabase = await staffClient();
  if (!supabase) return fail("Bu işlem için yetkin yok.");
  const { data: before } = await supabase.from("event_media").select("poster_path").eq("event_uid", uid).maybeSingle();
  if (!before?.poster_path) return { ok: true };
  const { error } = await supabase.from("event_media").update({ poster_path: null, poster_width: null, poster_height: null }).eq("event_uid", uid);
  if (error) return fail("Afiş kaldırılamadı.");
  await removeFiles(supabase, [before.poster_path]);
  refresh();
  return { ok: true };
}

/** Yüklenmiş fotoğrafları galerinin sonuna ekler. */
export async function addEventPhotos(uid: string, images: StoredImage[]): Promise<MediaResult> {
  const supabase = await staffClient();
  if (!supabase) return fail("Bu işlem için yetkin yok.");
  if (typeof uid !== "string" || !Array.isArray(images) || !images.length || images.length > 20 || !images.every((image) => validImage(uid, image))) {
    return fail("Geçersiz görsel.");
  }
  const problem = await ensureEvent(supabase, uid);
  if (problem) return fail(problem);
  const { data: existing } = await supabase.from("event_photos").select("position").eq("event_uid", uid).order("position", { ascending: false });
  if ((existing?.length ?? 0) + images.length > MAX_EVENT_PHOTOS) return fail(`Bir etkinliğe en fazla ${MAX_EVENT_PHOTOS} fotoğraf eklenebilir.`);
  const start = (existing?.[0]?.position ?? -1) + 1;
  const { error } = await supabase
    .from("event_photos")
    .insert(images.map((image, index) => ({ event_uid: uid, path: image.path, width: image.width, height: image.height, position: start + index })));
  if (error) return fail("Fotoğraflar kaydedilemedi.");
  refresh();
  return { ok: true };
}

export async function deleteEventPhoto(id: string): Promise<MediaResult> {
  const supabase = await staffClient();
  if (!supabase) return fail("Bu işlem için yetkin yok.");
  const { data: photo } = await supabase.from("event_photos").select("path").eq("id", id).maybeSingle();
  if (!photo) return fail("Fotoğraf bulunamadı.");
  const { error } = await supabase.from("event_photos").delete().eq("id", id);
  if (error) return fail("Fotoğraf silinemedi.");
  await removeFiles(supabase, [photo.path]);
  refresh();
  return { ok: true };
}

/** Fotoğrafı bir öne/arkaya taşır (sıralar 0..n-1 olarak yeniden yazılır). */
export async function moveEventPhoto(id: string, direction: -1 | 1): Promise<MediaResult> {
  const supabase = await staffClient();
  if (!supabase) return fail("Bu işlem için yetkin yok.");
  if (direction !== -1 && direction !== 1) return fail("Geçersiz yön.");
  const { data: photo } = await supabase.from("event_photos").select("event_uid").eq("id", id).maybeSingle();
  if (!photo) return fail("Fotoğraf bulunamadı.");
  const { data: list } = await supabase.from("event_photos").select("id, position").eq("event_uid", photo.event_uid).order("position").order("created_at");
  const order = (list ?? []).map((item) => item.id);
  const from = order.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= order.length) return { ok: true };
  [order[from], order[to]] = [order[to], order[from]];
  const changed = order.map((photoId, position) => ({ photoId, position })).filter(({ photoId, position }) => list?.find((item) => item.id === photoId)?.position !== position);
  for (const { photoId, position } of changed) {
    const { error } = await supabase.from("event_photos").update({ position }).eq("id", photoId);
    if (error) return fail("Sıra değiştirilemedi.");
  }
  refresh();
  return { ok: true };
}

/** Etkinliğin tüm görsellerini siler (takvimden kaldırılmış etkinlikler için). */
export async function deleteEventMedia(uid: string): Promise<MediaResult> {
  const supabase = await staffClient();
  if (!supabase) return fail("Bu işlem için yetkin yok.");
  const { data } = await supabase.from("event_media").select("poster_path, event_photos(path)").eq("event_uid", uid).maybeSingle();
  if (!data) return { ok: true };
  const { error } = await supabase.from("event_media").delete().eq("event_uid", uid);
  if (error) return fail("Görseller silinemedi.");
  await removeFiles(supabase, [...(data.poster_path ? [data.poster_path] : []), ...(data.event_photos ?? []).map((photo) => photo.path)]);
  refresh();
  return { ok: true };
}
