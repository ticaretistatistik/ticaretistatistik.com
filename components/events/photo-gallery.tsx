"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { mediaUrl, thumbPath, type EventPhoto } from "@/lib/event-media";

/** Etkinlik fotoğrafları: küçük resim ızgarası + tam ekran gezinme (ok tuşları, kaydırma). */
export function PhotoGallery({ photos, title }: { photos: EventPhoto[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const touchStart = useRef<number | null>(null);
  const count = photos.length;
  const go = useCallback((step: number) => setOpen((index) => (index === null ? index : (index + step + count) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    // Komşu fotoğrafları önceden yükle
    for (const step of [1, -1]) new Image().src = mediaUrl(photos[(open + step + count) % count].path);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go, photos, count]);

  const current = open === null ? null : photos[open];

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              className="group block w-full overflow-hidden rounded-xl bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 dark:bg-zinc-800"
              aria-label={`${index + 1}. fotoğrafı büyüt`}
            >
              <img
                src={mediaUrl(thumbPath(photo.path))}
                alt={`${title} — fotoğraf ${index + 1}`}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={open !== null} onOpenChange={(value) => !value && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] animate-fade-in bg-black/90 [animation-duration:150ms]" />
          <Dialog.Content
            className="fixed inset-0 z-[70] flex flex-col focus:outline-none"
            onTouchStart={(event) => (touchStart.current = event.touches[0]?.clientX ?? null)}
            onTouchEnd={(event) => {
              const start = touchStart.current;
              const end = event.changedTouches[0]?.clientX;
              touchStart.current = null;
              if (start !== null && end !== undefined && Math.abs(end - start) > 50) go(end < start ? 1 : -1);
            }}
          >
            <Dialog.Title className="sr-only">{title} fotoğrafları</Dialog.Title>
            <Dialog.Description className="sr-only">Ok tuşlarıyla ya da kaydırarak fotoğraflar arasında gezinebilirsin.</Dialog.Description>
            <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80">
              <span className="font-mono" aria-live="polite">
                {open !== null ? open + 1 : 0} / {count}
              </span>
              <Dialog.Close className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="Kapat">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6 sm:px-16">
              {current && (
                <img
                  key={current.id}
                  src={mediaUrl(current.path)}
                  alt={`${title} — fotoğraf ${(open ?? 0) + 1}`}
                  width={current.width}
                  height={current.height}
                  className="max-h-full max-w-full animate-fade-in object-contain [animation-duration:200ms]"
                />
              )}
              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="Önceki fotoğraf"
                    className="absolute left-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center sm:h-12 sm:w-12 rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="Sonraki fotoğraf"
                    className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center sm:h-12 sm:w-12 rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
