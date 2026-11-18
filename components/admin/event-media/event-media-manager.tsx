"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, ImagePlus, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import {
  addEventPhotos,
  deleteEventMedia,
  deleteEventPhoto,
  moveEventPhoto,
  removeEventPoster,
  setEventPoster,
  type MediaResult,
} from "@/app/yonetim/etkinlikler/actions";
import { PHOTO_SIZES, POSTER_SIZES, discardUploads, prepareImage, uploadPrepared } from "@/lib/event-image-upload";
import { MAX_EVENT_PHOTOS, mediaUrl, thumbPath, type EventPhoto, type StoredImage } from "@/lib/event-media";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const isImage = (file: File) => file.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
const errorText = (error: unknown) => (error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.");

function DropZone({
  id,
  multiple,
  disabled,
  onFiles,
  children,
  className,
}: {
  id: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  children: ReactNode;
  className?: string;
}) {
  const [over, setOver] = useState(false);
  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (!disabled) onFiles(Array.from(event.dataTransfer.files ?? []));
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:border-brand-accent",
        over ? "border-brand-accent bg-brand-accent/5" : "border-border bg-background hover:border-brand-accent",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
    >
      {children}
      <input
        id={id}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </label>
  );
}

function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-rose-600 dark:text-rose-400">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40";

/** Bir takvim etkinliğinin afişini ve fotoğraf galerisini yönetir. */
export function EventMediaManager({ uid, title, poster, photos }: { uid: string; title: string; poster: StoredImage | null; photos: EventPhoto[] }) {
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [queue, setQueue] = useState<{ total: number; done: number } | null>(null);
  const [failures, setFailures] = useState<string[]>([]);
  const [busyPhoto, setBusyPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const flushChain = useRef<Promise<void>>(Promise.resolve());

  // Yükleme sürerken sayfadan çıkılmasın
  useEffect(() => {
    if (!queue && !posterBusy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [queue, posterBusy]);

  async function uploadPoster(files: File[]) {
    const file = files.find(isImage);
    if (!file) return setPosterError("Bir görsel dosyası seç.");
    setPosterBusy(true);
    setPosterError(null);
    let stored: StoredImage | null = null;
    try {
      stored = await uploadPrepared(uid, await prepareImage(file, POSTER_SIZES));
      const result = await setEventPoster(uid, stored);
      if (!result.ok) {
        await discardUploads([stored]);
        setPosterError(result.error);
      }
    } catch (error) {
      setPosterError(errorText(error));
    } finally {
      setPosterBusy(false);
    }
  }

  async function dropPoster() {
    if (!window.confirm("Afiş kaldırılsın mı?")) return;
    setPosterBusy(true);
    const result = await removeEventPoster(uid);
    setPosterBusy(false);
    setPosterError(result.ok ? null : result.error);
  }

  async function uploadPhotos(selected: File[]) {
    const room = MAX_EVENT_PHOTOS - photos.length;
    const images = selected.filter(isImage).sort((a, b) => a.name.localeCompare(b.name, "tr", { numeric: true }));
    setPhotoError(images.length > room ? `Bir etkinliğe en fazla ${MAX_EVENT_PHOTOS} fotoğraf eklenebilir; ${images.length - Math.max(0, room)} fotoğraf eklenmedi.` : null);
    const list = images.slice(0, Math.max(0, room));
    if (!list.length) return;
    setFailures([]);
    setQueue({ total: list.length, done: 0 });

    let pending: { index: number; image: StoredImage }[] = [];
    let done = 0;
    // Yüklenenler 6'şar kaydedilir; kayıtlar sırayla yapılır ki fotoğraf sırası korunsun
    const flush = () => {
      const batch = pending.sort((a, b) => a.index - b.index).map((item) => item.image);
      pending = [];
      if (!batch.length) return flushChain.current;
      flushChain.current = flushChain.current.then(async () => {
        const result: MediaResult = await addEventPhotos(uid, batch).catch(() => ({ ok: false, error: "Fotoğraflar kaydedilemedi." }) as MediaResult);
        if (!result.ok) {
          await discardUploads(batch).catch(() => {});
          setFailures((list) => [...list, `${batch.length} fotoğraf kaydedilemedi: ${result.error}`]);
        }
      });
      return flushChain.current;
    };
    let cursor = 0;
    const worker = async () => {
      while (cursor < list.length) {
        const index = cursor++;
        const file = list[index];
        try {
          pending.push({ index, image: await uploadPrepared(uid, await prepareImage(file, PHOTO_SIZES)) });
          if (pending.length >= 6) await flush();
        } catch (error) {
          setFailures((items) => [...items, `${file.name}: ${errorText(error)}`]);
        } finally {
          done += 1;
          setQueue({ total: list.length, done });
        }
      }
    };
    // Telefonlarda bellek yetsin diye aynı anda en fazla iki fotoğraf işlenir
    await Promise.all([worker(), worker()]);
    await flush();
    setQueue(null);
  }

  async function photoAction(id: string, action: () => Promise<MediaResult>) {
    setBusyPhoto(id);
    const result = await action();
    setBusyPhoto(null);
    setPhotoError(result.ok ? null : result.error);
  }

  async function deleteAll() {
    if (!window.confirm(`“${title}” etkinliğinin afişi ve ${photos.length} fotoğrafı kalıcı olarak silinsin mi?`)) return;
    const result = await deleteEventMedia(uid);
    if (!result.ok) setPhotoError(result.error);
  }

  const uploading = queue !== null;

  return (
    <div className="space-y-6">
      {/* Afiş */}
      <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <h2 className="font-semibold text-foreground">Afiş</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Etkinlik kartında ve sayfasının başında görünür. Dikey (4:5) afişler en iyi sonucu verir.</p>
        <div className="mt-5">
          {poster ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <img
                src={mediaUrl(thumbPath(poster.path))}
                alt={`${title} afişi`}
                width={poster.width}
                height={poster.height}
                className="max-h-80 w-auto max-w-full rounded-xl border border-border object-contain sm:max-w-[16rem]"
              />
              <div className="flex flex-wrap gap-2">
                <label
                  htmlFor="afis-degistir"
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-medium text-foreground hover:bg-muted focus-within:ring-2 focus-within:ring-brand-accent",
                    posterBusy && "pointer-events-none opacity-60",
                  )}
                >
                  {posterBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  Değiştir
                  <input
                    id="afis-degistir"
                    type="file"
                    accept={ACCEPT}
                    disabled={posterBusy}
                    className="sr-only"
                    onChange={(event) => {
                      uploadPoster(Array.from(event.target.files ?? []));
                      event.target.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={dropPoster}
                  disabled={posterBusy}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-rose-600 hover:bg-rose-500/10 disabled:opacity-60 dark:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                  Kaldır
                </button>
              </div>
            </div>
          ) : (
            <DropZone id="afis-yukle" disabled={posterBusy} onFiles={uploadPoster} className="sm:max-w-md">
              {posterBusy ? <Loader2 className="h-8 w-8 animate-spin text-brand-accent" /> : <ImagePlus className="h-8 w-8 text-muted-foreground" />}
              <span className="text-sm font-semibold text-foreground">{posterBusy ? "Afiş yükleniyor…" : "Afiş seç ya da buraya sürükle"}</span>
              <span className="text-xs text-muted-foreground">JPG, PNG ya da WebP</span>
            </DropZone>
          )}
          {posterError && <ErrorLine>{posterError}</ErrorLine>}
        </div>
      </section>

      {/* Fotoğraflar */}
      <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-foreground">Fotoğraflar</h2>
          <span className="font-mono text-xs text-muted-foreground">
            {photos.length} / {MAX_EVENT_PHOTOS}
          </span>
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Etkinlik sayfasında galeri olarak görünür; fotoğraflı geçmiş etkinlikler arşivde de listelenir. Fotoğraflar yüklenmeden önce küçültülür ve konum
          bilgisi silinir.
        </p>

        <DropZone id="foto-yukle" multiple disabled={uploading || photos.length >= MAX_EVENT_PHOTOS} onFiles={uploadPhotos} className="mt-5">
          {uploading ? <Loader2 className="h-8 w-8 animate-spin text-brand-accent" /> : <Upload className="h-8 w-8 text-muted-foreground" />}
          <span className="text-sm font-semibold text-foreground">{uploading ? "Fotoğraflar yükleniyor…" : "Fotoğrafları seç ya da buraya sürükle"}</span>
          <span className="text-xs text-muted-foreground">Birden çok fotoğraf seçebilirsin · JPG, PNG ya da WebP</span>
        </DropZone>

        {queue && (
          <div className="mt-4" role="status" aria-live="polite">
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-brand-accent transition-[width]" style={{ width: `${(queue.done / queue.total) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {queue.done} / {queue.total} fotoğraf işlendi. Bitene kadar sayfayı kapatma.
            </p>
          </div>
        )}
        {failures.length > 0 && (
          <ErrorLine>
            {failures.length} fotoğraf yüklenemedi:
            <span className="mt-1 block text-xs">{failures.slice(0, 5).join(" · ")}</span>
          </ErrorLine>
        )}
        {photoError && <ErrorLine>{photoError}</ErrorLine>}

        {photos.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo, index) => (
              <li key={photo.id} className="group relative overflow-hidden rounded-xl border border-border bg-muted">
                <img
                  src={mediaUrl(thumbPath(photo.path))}
                  alt={`${title} — fotoğraf ${index + 1}`}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  className={cn("aspect-square w-full object-cover", busyPhoto === photo.id && "opacity-50")}
                />
                <span className="absolute left-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[11px] text-white backdrop-blur">{index + 1}</span>
                <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label={`${index + 1}. fotoğrafı öne al`}
                      disabled={index === 0 || busyPhoto !== null}
                      onClick={() => photoAction(photo.id, () => moveEventPhoto(photo.id, -1))}
                      className={iconButton}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${index + 1}. fotoğrafı geriye al`}
                      disabled={index === photos.length - 1 || busyPhoto !== null}
                      onClick={() => photoAction(photo.id, () => moveEventPhoto(photo.id, 1))}
                      className={iconButton}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`${index + 1}. fotoğrafı sil`}
                    disabled={busyPhoto !== null}
                    onClick={() => {
                      if (window.confirm(`${index + 1}. fotoğraf silinsin mi?`)) photoAction(photo.id, () => deleteEventPhoto(photo.id));
                    }}
                    className={cn(iconButton, "hover:bg-rose-600")}
                  >
                    {busyPhoto === photo.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(poster || photos.length > 0) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={deleteAll}
            disabled={uploading}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            Tüm görselleri sil
          </button>
        </div>
      )}
    </div>
  );
}
