import type { Metadata } from "next";
import { QrGenerator } from "@/components/tools/qr-generator";
import { ToolHeader } from "@/components/tools/tool-header";

export const metadata: Metadata = {
  title: "QR Kod Oluşturucu",
  description: "Bağlantı, metin, Wi‑Fi ya da kişi kartı için logolu ve renkli QR kod oluştur; PNG veya SVG olarak indir. Ücretsiz, kayıt gerektirmez.",
};export default function QrCodePage() {
  return (
    <div className="relative overflow-hidden">
      <ToolHeader title="QR kod oluşturucu.">
        Etkinlik afişi, sunum ya da kartvizit için bağlantı, metin, Wi‑Fi veya kişi kartı içeren QR kod oluştur. Rengini seç, istersen logonu ekle; PNG ya da
        SVG olarak indir.
      </ToolHeader>
      <div className="container-custom pb-24">
        <QrGenerator />
      </div>
    </div>
  );
}
