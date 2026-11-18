import type { Metadata } from "next";
import { CertificateStudio } from "@/components/admin/certificate/certificate-studio";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Katılım belgeleri" };

export default async function CertificatesPage() {
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Katılım belgeleri</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Etkinlik katılımcı listesini Excel olarak yükle, hangi satır ve sütunların kullanılacağını seç, belge metnini düzenle; her katılımcı için sitenin
        renkleri ve logosuyla bir PDF hazırlanır ve hepsi tek ZIP olarak iner. Liste veritabanına kaydedilmez.
      </p>
      <div className="mt-8">
        <CertificateStudio />
      </div>
    </div>
  );
}
