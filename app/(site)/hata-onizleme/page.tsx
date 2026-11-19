import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hata sayfası önizlemesi",
  robots: { index: false, follow: false },
};

/**
 * Sitenin hata sayfasının önizlemesi: yönetim panelindeki Bakım modu sayfasından açılır ve
 * sunucuda bilerek hata oluşturur (app/(site)/error.tsx gösterilir). Yalnızca yöneticiler
 * tetikleyebilir; diğer herkes 404 görür.
 */
export default async function ErrorPreviewPage() {
  const session = await getSession();
  if (session?.profile?.role !== "admin") notFound();
  throw new Error("Hata sayfası önizlemesi (yönetim panelinden açıldı; gerçek bir sorun yok)");
}
