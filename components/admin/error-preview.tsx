"use client";

import { useState } from "react";
import { ArrowUpRight, LayoutPanelLeft } from "lucide-react";

const buttonClass =
  "inline-flex h-10 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

/** Çizim sırasında hata fırlatır; panelin hata ekranı (app/yonetim/error.tsx) onu yakalar. */
function Throw(): never {
  throw new Error("Önizleme: panelin hata ekranı. Gerçek bir sorun yok; Tekrar dene ile sayfaya dönebilirsin.");
}

/**
 * Hata sayfalarının önizlemesi (yalnızca yöneticiler). Site önizlemesi yeni sekmede sunucuda
 * gerçek bir hata oluşturur (app/(site)/hata-onizleme); panel önizlemesi bu sayfada tarayıcıda
 * hata oluşturur ve "Tekrar dene" ile sayfa geri gelir. Veriler etkilenmez.
 */
export function ErrorPreview() {
  const [panelError, setPanelError] = useState(false);

  return (
    <section aria-labelledby="hata-onizleme" className="mt-12 rounded-2xl border border-border bg-card p-5 md:p-6">
      {panelError && <Throw />}
      <h2 id="hata-onizleme" className="font-serif text-xl font-normal text-foreground">
        Hata sayfalarını önizle
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
        Bir şey bozulduğunda ziyaretçilerin ve ekibin göreceği ekranlar. Önizleme bilerek bir hata oluşturur; site ve veriler etkilenmez.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a href="/hata-onizleme" target="_blank" rel="noopener" className={buttonClass}>
          Sitenin hata sayfası
          <ArrowUpRight className="h-4 w-4" />
          <span className="sr-only">(yeni sekmede açılır)</span>
        </a>
        <button type="button" onClick={() => setPanelError(true)} className={buttonClass}>
          <LayoutPanelLeft className="h-4 w-4" />
          Panelin hata ekranı
        </button>
      </div>
    </section>
  );
}
