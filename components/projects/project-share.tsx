"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Copy, Download, Instagram, Loader2, Share2, X } from "lucide-react";
import { Segmented, focusRing, labelClass, secondaryButton } from "@/components/tools/tool-parts";
import { SHARE_SIZES, renderShareImage, shareCaption, type ShareFormat, type ShareOptions, type ShareProject, type ShareTheme } from "@/lib/share-image";
import { cn } from "@/lib/utils";

const FORMAT_LABEL: Record<ShareFormat, string> = { post: "gonderi", story: "hikaye" };

/** Proje sayfasında: Instagram gönderisi ve hikâyesi için görsel üretir (tarayıcıda, hiçbir şey yüklenmez). */
export function ProjectShare({ project }: { project: ShareProject }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ShareFormat>("post");
  const [theme, setTheme] = useState<ShareTheme>("navy");
  const [showQr, setShowQr] = useState(true);
  const [showCover, setShowCover] = useState(Boolean(project.coverUrl));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderId = useRef(0);
  const caption = shareCaption(project);

  useEffect(() => {
    try {
      const probe = new File([new Blob(["x"], { type: "image/png" })], "deneme.png", { type: "image/png" });
      setCanShareFiles(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = ++renderId.current;
    const options: ShareOptions = { format, theme, showQr, showCover };
    // Pencere açılınca canvas DOM'a yerleşsin diye bir kare bekle
    const frame = requestAnimationFrame(async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      setBusy(true);
      setError("");
      try {
        // Yarışan çizimlerde yalnızca sonuncusu ekrana yansısın: önce gizli canvas'a çiz, sonra kopyala
        const offscreen = document.createElement("canvas");
        await renderShareImage(offscreen, project, options);
        if (id !== renderId.current) return;
        canvas.width = offscreen.width;
        canvas.height = offscreen.height;
        canvas.getContext("2d")?.drawImage(offscreen, 0, 0);
      } catch {
        if (id === renderId.current) setError("Görsel oluşturulamadı. Sayfayı yenileyip tekrar dene.");
      } finally {
        if (id === renderId.current) setBusy(false);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, format, theme, showQr, showCover, project]);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  const fileName = `${project.slug}-instagram-${FORMAT_LABEL[format]}.png`;
  const toBlob = () =>
    new Promise<Blob>((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas) return reject(new Error("canvas yok"));
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("boş"))), "image/png");
    });

  const download = async () => {
    try {
      const href = URL.createObjectURL(await toBlob());
      const link = document.createElement("a");
      link.href = href;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setError("İndirilemedi.");
    }
  };

  const share = async () => {
    try {
      const file = new File([await toBlob()], fileName, { type: "image/png" });
      await navigator.share({ files: [file], title: project.title, text: caption });
    } catch (shareError) {
      if ((shareError as Error)?.name !== "AbortError") setError("Paylaşılamadı; görseli indirip Instagram'dan yükleyebilirsin.");
    }
  };

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(done);
    } catch {
      setError("Kopyalanamadı.");
    }
  };

  const size = SHARE_SIZES[format];

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-foreground/20 hover:bg-muted",
            focusRing,
          )}
        >
          <Instagram aria-hidden="true" className="h-4 w-4" />
          Instagram görseli
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm data-[state=open]:animate-fade-in motion-reduce:animate-none" />
        <Dialog.Content className="fixed inset-0 z-[60] m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(60rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4 border-b border-border p-5">
            <div>
              <Dialog.Title className="text-lg font-semibold text-foreground">Instagram görseli</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted-foreground">Projeyi gönderi ya da hikâye olarak paylaşmak için hazır görsel.</Dialog.Description>
            </div>
            <Dialog.Close className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)} aria-label="Kapat">
              <X aria-hidden="true" className="h-5 w-5" />
            </Dialog.Close>
          </div>

          <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="flex items-start justify-center rounded-xl bg-muted/60 p-4">
              <div className="relative w-full" style={{ maxWidth: format === "story" ? 300 : 420 }}>
                <canvas
                  ref={canvasRef}
                  width={size.width}
                  height={size.height}
                  role="img"
                  aria-label={`${project.title}: Instagram ${format === "story" ? "hikâyesi" : "gönderisi"} önizlemesi`}
                  className="block h-auto w-full rounded-lg shadow-lg"
                  style={{ aspectRatio: `${size.width} / ${size.height}` }}
                />
                {busy && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/10">
                    <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin text-white motion-reduce:animate-none" />
                    <span className="sr-only">Görsel hazırlanıyor</span>
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-5">
              <Segmented
                legend="Biçim"
                name="paylasim-bicim"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "post", label: "Gönderi 4:5" },
                  { value: "story", label: "Hikâye 9:16" },
                ]}
              />
              <Segmented
                legend="Tema"
                name="paylasim-tema"
                value={theme}
                onChange={setTheme}
                options={[
                  { value: "navy", label: "Lacivert" },
                  { value: "light", label: "Açık" },
                ]}
              />
              <fieldset className="space-y-2">
                <legend className={cn(labelClass, "mb-1.5")}>Görselde</legend>
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={showQr} onChange={(event) => setShowQr(event.target.checked)} className="h-4 w-4 accent-[hsl(var(--brand-accent))]" />
                  Sayfaya giden QR kod
                </label>
                <label className={cn("flex items-center gap-2 text-sm", project.coverUrl ? "text-foreground" : "text-muted-foreground")}>
                  <input
                    type="checkbox"
                    checked={showCover && Boolean(project.coverUrl)}
                    disabled={!project.coverUrl}
                    onChange={(event) => setShowCover(event.target.checked)}
                    className="h-4 w-4 accent-[hsl(var(--brand-accent))]"
                  />
                  Kapak görseli{!project.coverUrl && " (bu projede yok)"}
                </label>
              </fieldset>

              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={download}
                  disabled={busy}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-50 dark:hover:bg-brand-light",
                    focusRing,
                  )}
                >
                  <Download aria-hidden="true" className="h-4 w-4" />
                  PNG indir
                </button>
                {canShareFiles && (
                  <button type="button" onClick={share} disabled={busy} className={secondaryButton}>
                    <Share2 aria-hidden="true" className="h-4 w-4" />
                    Paylaş (Instagram…)
                  </button>
                )}
                {format === "story" && (
                  <button type="button" onClick={() => copy(project.url, "Bağlantı kopyalandı")} className={secondaryButton}>
                    <Copy aria-hidden="true" className="h-4 w-4" />
                    Bağlantıyı kopyala
                  </button>
                )}
              </div>
              {format === "story" && <p className="-mt-2 text-xs text-muted-foreground">Hikâyede &quot;Bağlantı&quot; çıkartmasına yapıştır; izleyenler tek dokunuşla sayfaya gelir.</p>}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="paylasim-aciklama" className={labelClass}>
                    Açıklama metni
                  </label>
                  <button type="button" onClick={() => copy(caption, "Açıklama kopyalandı")} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground", focusRing)}>
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                    Kopyala
                  </button>
                </div>
                <textarea id="paylasim-aciklama" readOnly value={caption} rows={6} className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-xs leading-relaxed text-foreground" />
              </div>

              <p aria-live="polite" className={cn("min-h-5 text-sm", error ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400")}>
                {error ||
                  (status && (
                    <span className="inline-flex items-center gap-1.5">
                      <Check aria-hidden="true" className="h-4 w-4" />
                      {status}
                    </span>
                  ))}
              </p>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
