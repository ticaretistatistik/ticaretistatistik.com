import type { Metadata } from "next";
import { DescriptiveTool } from "@/components/tools/descriptive-tool";
import { ToolHeader } from "@/components/tools/tool-header";

export const metadata: Metadata = {
  title: "Tanımlayıcı İstatistik Hesaplama",
  description:
    "Verini yapıştır; ortalama, medyan, mod, standart sapma, varyans, çeyrekler, çarpıklık, basıklık, güven aralığı, histogram ve kutu grafiği anında hesaplansın. Türkçe ondalık virgülü destekler.",
};

export default function DescriptivePage() {
  return (
    <div className="relative overflow-hidden">
      <ToolHeader title="Tanımlayıcı istatistik.">
        Excel&apos;den bir sütunu yapıştır; özet istatistikleri, histogramı ve kutu grafiğini anında gör. Türkçe ondalık virgül (3,5) desteklenir.
      </ToolHeader>
      <div className="container-custom pb-24">
        <DescriptiveTool />
      </div>
    </div>
  );
}
