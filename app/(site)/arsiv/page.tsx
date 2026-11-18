import { archive } from "#site/content";
import { Metadata } from "next";
import { LayoutGrid } from "lucide-react";
import { getEvents } from "@/lib/calendar";
import { eventHref, mediaUrl, thumbPath } from "@/lib/event-media";
import { getEventMediaIndex } from "@/lib/event-media-data";
import { calendarText } from "@/lib/event-text";

import { ArchiveTabs, type ArchiveItem } from "./archive-tabs";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Arşiv",
  description: "Geçmiş etkinliklerimiz, eğitimlerimiz ve panellerimizden kareler.",
};

export default async function ArchiveIndexPage() {
  // Panelden fotoğraf yüklenmiş geçmiş etkinlikler + depodaki Markdown arşiv kayıtları
  const [events, media] = await Promise.all([getEvents(), getEventMediaIndex()]);
  const calendar = new Map(events.map((event) => [event.id, event]));
  const now = Date.now();
  const fromPanel: ArchiveItem[] = Array.from(media.values())
    .filter((item) => item.photoCount > 0 && calendar.get(item.uid)?.status !== "upcoming" && new Date(item.startsAt).getTime() <= now)
    .map((item) => {
      const event = calendar.get(item.uid);
      // Arşiv kartı fotoğrafla açılır (afişler kırpılınca yazıları kesilir)
      const photo = item.firstPhoto ?? item.poster;
      return {
        key: `etkinlik-${item.uid}`,
        href: eventHref(item.uid),
        title: event?.title ?? item.title,
        date: item.startsAt,
        description: event ? calendarText(event.description).replace(/\s+/g, " ") : "",
        cover: photo ? mediaUrl(thumbPath(photo.path)) : null,
        photoCount: item.photoCount,
      };
    });
  const fromFiles: ArchiveItem[] = archive.map((item) => ({
    key: item.slug,
    href: item.permalink,
    title: item.title,
    date: item.date,
    description: item.description,
    cover: item.cover ? item.cover.src : null,
    photoCount: item.gallery?.length ?? 0,
  }));
  const sortedArchives = [...fromPanel, ...fromFiles].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="bg-zinc-50 dark:bg-background min-h-screen">
      <div className="container-custom pt-12 pb-24">
        
        {/* Header Section */}
        <header className="mb-10 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center bg-brand-accent/10 p-3 rounded-2xl mb-6">
            <LayoutGrid className="w-8 h-8 text-brand-accent" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-brand-ink dark:text-white mb-6">
            Etkinlik Arşivi
          </h1>
          <p className="text-lg md:text-xl text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Geçmişte düzenlediğimiz zirveler, atölyeler ve tüm etkinliklerin özetleri, fotoğraf galerileri ve video kayıtları.
          </p>
        </header>

        {/* Tabs Section */}
        <ArchiveTabs archives={sortedArchives} />

      </div>
    </div>
  );
}
