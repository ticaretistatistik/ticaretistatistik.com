import type { Metadata } from "next";
import { MeanTestTool } from "@/components/tools/mean-test-tool";
import { ToolHeader } from "@/components/tools/tool-header";

export const metadata: Metadata = {
  title: "Tek Örneklem z ve t Testi",
  description: "Örneklem ortalamasını bir değerle karşılaştır: t ya da z testi, p-değeri, kritik değer, güven aralığı ve etki büyüklüğü; ham veriyle ya da özet değerlerle.",
};

export default function MeanTestPage() {
  return (
    <div className="relative overflow-hidden">
      <ToolHeader eyebrow="Araç · Hipotez testi" title="z ve t testi.">
        Örneklemin ortalaması, beklenen bir değerden anlamlı şekilde farklı mı? Özet değerleri gir ya da veriyi yapıştır; test, güven aralığı ve yorumu birlikte gör.
      </ToolHeader>
      <div className="container-custom pb-24">
        <MeanTestTool />
      </div>
    </div>
  );
}
