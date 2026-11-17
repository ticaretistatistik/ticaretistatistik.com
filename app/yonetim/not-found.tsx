import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function PanelNotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 text-center md:p-10">
      <SearchX className="mx-auto h-8 w-8 text-muted-foreground" />
      <h1 className="mt-4 font-serif text-2xl text-foreground">Sayfa bulunamadı</h1>
      <p className="mt-2 text-sm text-muted-foreground">Aradığın kayıt silinmiş olabilir ya da bu sayfayı görme yetkin yok.</p>
      <Link href="/yonetim" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand-accent hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Panele dön
      </Link>
    </div>
  );
}
