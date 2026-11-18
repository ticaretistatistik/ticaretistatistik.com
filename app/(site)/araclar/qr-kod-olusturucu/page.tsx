import type { Metadata } from "next";
import { QrGenerator } from "@/components/tools/qr-generator";
import { Eyebrow } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: "QR Kod Oluşturucu",
  description: "Bağlantı, metin, Wi‑Fi ya da kişi kartı için logolu ve renkli QR kod oluştur; PNG veya SVG olarak indir. Ücretsiz, kayıt gerektirmez.",
};

export default function QrCodePage() {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-20rem] -z-10 h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-tint/30 blur-[140px] dark:bg-brand-tint/[0.08]"
      />
      <div className="container-custom pb-10 pt-12 md:pb-14 md:pt-20">
        <Eyebrow className="animate-fade-up">Araç</Eyebrow>
        <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.5rem,6vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
          QR kod oluşturucu.
        </h1>
        <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
          Etkinlik afişi, sunum ya da kartvizit için bağlantı, metin, Wi‑Fi veya kişi kartı içeren QR kod oluştur. Rengini seç, istersen logonu ekle;
          PNG ya da SVG olarak indir.
        </p>
      </div>
      <div className="container-custom pb-24">
        <QrGenerator />
      </div>
    </div>
  );
}
