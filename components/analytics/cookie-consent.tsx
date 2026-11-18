"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie } from "lucide-react";
import { OPEN_CONSENT_EVENT, loadGoogleAnalytics, readConsent, stopGoogleAnalytics, writeConsent } from "@/lib/analytics";

const button =
  "inline-flex h-10 flex-1 items-center justify-center rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:border-brand-accent hover:bg-brand-light/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:flex-none dark:hover:bg-brand-accent/15";

/**
 * Çerez uyarısı: Google Analytics yalnızca "Kabul et" ile yüklenir. "Reddet" ve "Kabul et"
 * eşit görünür (KVKK çerez rehberi). Tercih 6 ay saklanır; altbilgideki "Çerez tercihleri"
 * bağlantısı uyarıyı yeniden açar. Yönetim panelinde gösterilmez.
 */
export function CookieConsent({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [fromSettings, setFromSettings] = useState(false);
  const firstButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const choice = readConsent();
    if (choice?.analytics) loadGoogleAnalytics(gaId);
    if (!choice) setOpen(true);
    const reopen = () => {
      setFromSettings(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, [gaId]);

  // Altbilgiden açıldığında klavye kullanıcısı doğrudan seçeneklere gelsin
  useEffect(() => {
    if (open && fromSettings) firstButton.current?.focus();
  }, [open, fromSettings]);

  const choose = (analytics: boolean) => {
    writeConsent(analytics);
    if (analytics) loadGoogleAnalytics(gaId);
    else stopGoogleAnalytics();
    setOpen(false);
    setFromSettings(false);
  };

  if (!open || /^\/yonetim(\/|$)/.test(pathname)) return null;

  return (
    <section
      role="region"
      aria-labelledby="cerez-baslik"
      className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-border bg-card p-5 shadow-2xl shadow-brand-navy/15 animate-dialog-in motion-reduce:animate-none print:hidden sm:inset-x-auto sm:bottom-6 sm:left-6 sm:max-w-md"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand-ink dark:bg-brand-accent/15">
          <Cookie aria-hidden="true" className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 id="cerez-baslik" className="text-base font-semibold">
            Çerez tercihin
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            İzin verirsen, hangi sayfaların ne kadar ziyaret edildiğini ölçmek için Google Analytics çerezlerini kullanırız. Reklam çerezi
            kullanmıyoruz; reddetsen de site aynı şekilde çalışır.{" "}
            <Link href="/gizlilik#cerezler" className="font-medium text-foreground underline underline-offset-2 hover:text-brand-accent">
              Ayrıntılar
            </Link>
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-2 sm:justify-end">
        <button ref={firstButton} type="button" onClick={() => choose(false)} className={button}>
          Reddet
        </button>
        <button type="button" onClick={() => choose(true)} className={button}>
          Kabul et
        </button>
      </div>
    </section>
  );
}
