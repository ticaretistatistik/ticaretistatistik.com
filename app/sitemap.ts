import type { MetadataRoute } from "next";
import { archive, docs } from "#site/content";
import { getEvents } from "@/lib/calendar";
import { eventHref } from "@/lib/event-media";
import { getEventMediaIndex } from "@/lib/event-media-data";
import { absoluteUrl } from "@/lib/site";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

// Saatte bir yeniden üretilir; yeni yazı, terim, proje ve etkinlikler en geç bir saatte haritaya girer.
export const revalidate = 3600;

/**
 * Herkese açık sayfalar. Giriş gerektiren sayfalar (/giris, /hesabim, /mentor, /yonetim,
 * başvuru ve katılım formları) bilerek dışarıda; robots.txt bunların taranmasını da engeller.
 */
const STATIC_PAGES = [
  "/",
  "/etkinlikler",
  "/arsiv",
  "/blog",
  "/projeler",
  "/sozluk",
  "/ekibimiz",
  "/mentorluk",
  "/mezun-agi",
  "/marka-kimligi",
  "/araclar",
  "/araclar/tanimlayici-istatistik",
  "/araclar/normal-dagilim",
  "/araclar/z-ve-t-testi",
  "/araclar/qr-kod-olusturucu",
  "/gizlilik",
  "/kvkk",
  "/kullanim-kosullari",
];

type Entry = MetadataRoute.Sitemap[number];

const entry = (path: string, lastModified?: string | Date | null): Entry => ({
  url: absoluteUrl(path),
  ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
});

/** Yayındaki kayıtların adresi ve son güncellenme zamanı; veritabanına ulaşılamazsa boş liste. */
async function publishedRows(table: "posts" | "projects" | "glossary_terms", prefix: string): Promise<Entry[]> {
  if (!isSupabaseConfigured()) return [];
  const client = createPublicClient();
  const query =
    table === "projects"
      ? client.from("projects").select("slug, updated_at").eq("publish_status", "published")
      : client.from(table).select("slug, updated_at").eq("status", "published");
  const { data, error } = await query;
  if (error || !data) {
    console.error(`[sitemap] ${table} okunamadı:`, error?.message);
    return [];
  }
  return data.map((row) => entry(`${prefix}/${row.slug}`, row.updated_at));
}

/** Takvimdeki etkinlikler + takvimden kalkmış ama görselleri duran etkinlikler. */
async function eventEntries(): Promise<Entry[]> {
  const [events, media] = await Promise.all([getEvents().catch(() => []), getEventMediaIndex().catch(() => new Map())]);
  const uids = new Set(events.map((event) => event.id).concat(Array.from(media.keys())));
  return Array.from(uids, (uid) => entry(eventHref(uid)));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, projects, terms, events] = await Promise.all([
    publishedRows("posts", "/blog"),
    publishedRows("projects", "/projeler"),
    publishedRows("glossary_terms", "/sozluk"),
    eventEntries(),
  ]);

  return [
    ...STATIC_PAGES.map((path) => entry(path)),
    ...posts,
    ...events,
    ...archive.map((item) => entry(`/arsiv/${item.slug}`, item.date)),
    ...projects,
    ...terms,
    ...docs.map((doc) => entry(doc.permalink)),
  ];
}
