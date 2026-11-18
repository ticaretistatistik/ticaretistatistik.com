import type { Metadata } from "next";
import { NormalTool } from "@/components/tools/normal-tool";
import { ToolHeader } from "@/components/tools/tool-header";

export const metadata: Metadata = {
  title: "Normal Dağılım Hesaplama",
  description: "Normal dağılımda olasılık (z tablosu) ve ters hesap: P(X < a), P(a < X < b), yüzdelikler ve kritik değerler, çan eğrisi üzerinde.",
};

export default function NormalPage() {
  return (
    <div className="relative overflow-hidden">
      <ToolHeader title="Normal dağılım.">
        z tablosuna bakmadan olasılık hesapla ya da tersini yap: verilen olasılığa karşılık gelen değeri bul. Taralı alan, hesaplanan olasılığın kendisidir.
      </ToolHeader>
      <div className="container-custom pb-24">
        <NormalTool />
      </div>
    </div>
  );
}
