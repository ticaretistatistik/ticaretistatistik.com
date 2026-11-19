"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, ClipboardCopy, Loader2, RotateCcw, ServerCrash } from "lucide-react";
import { useRetry, type BoundaryError } from "@/components/errors/use-retry";
import { panelSection } from "./panel-nav";

const timeFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Europe/Istanbul",
});

/**
 * Panel sayfalarının hata ekranı. Kenar menü yerinde kalır; ekibin sorunu geliştiriciye
 * iletebilmesi için sayfa, zaman ve hata kodu bir "hata kaydı" olarak gösterilir ve tek
 * tuşla kopyalanır. Sunucu hatalarının ayrıntısı üretimde gizlenir; hata kodu Vercel
 * kayıtlarındaki asıl hatayı bulmaya yarar. İstemci hatalarında mesaj da gösterilir.
 */
export function PanelError({ error, reset }: { error: BoundaryError; reset: () => void }) {
  const { retry, pending } = useRetry(error, reset);
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const section = panelSection(pathname);
  // Sunucuda çizilen ilk hâlle tarayıcıdaki uyuşsun diye zaman yalnızca tarayıcıda yazılır
  const [time, setTime] = useState("…");
  const [copied, setCopied] = useState(false);

  useEffect(() => setTime(timeFormat.format(new Date())), [error]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const page = query ? `${pathname}?${query}` : pathname;
  const message = error.digest ? null : error.message || null;
  const rows = useMemo(
    () =>
      [
        ["Sayfa", page],
        ["Zaman", time],
        ["Hata kodu", error.digest ?? "yok (tarayıcıda oluştu)"],
        ...(message ? [["Mesaj", message]] : []),
      ] as [string, string][],
    [page, time, error.digest, message],
  );

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(rows.map(([key, value]) => `${key}: ${value}`).join("\n"));
      setCopied(true);
    } catch {
      // Pano izni yoksa kayıt zaten ekranda okunabilir.
    }
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card p-6 md:p-8">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400">
          <ServerCrash className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          {section && <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">{section.group}</p>}
          <h1 className="font-serif text-2xl font-normal text-foreground md:text-3xl">{section ? `${section.label} yüklenemedi` : "Bu sayfa yüklenemedi"}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Sayfa hazırlanırken bir hata oluştu. Bağlantı ya da veritabanı kaynaklı geçici bir sorunsa tekrar denemek yeterli olur. Sürerse aşağıdaki
            kaydı geliştirici ekibe ilet.
          </p>
        </div>
      </div>

      <section aria-label="Hata kaydı" className="mt-6 overflow-hidden rounded-2xl border border-border bg-muted/40">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
            Hata kaydı
          </p>
          <button
            type="button"
            onClick={copyReport}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            {copied ? "Kopyalandı" : "Kaydı kopyala"}
          </button>
        </div>
        <dl className="divide-y divide-border/70 font-mono text-xs">
          {rows.map(([key, value]) => (
            <div key={key} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-3">
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="break-all text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {error.digest && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Asıl hata sunucu kayıtlarındadır: Vercel&apos;de projenin <span className="font-medium text-foreground">Logs</span> sekmesinde hata kodunu arat.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={retry}
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-70 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          Tekrar dene
        </button>
        <Link
          href="/yonetim"
          className="inline-flex h-11 items-center rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          Panelin ana sayfası
        </Link>
      </div>
    </div>
  );
}
