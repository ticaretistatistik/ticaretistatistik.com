import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { ErrorPreview } from "@/components/admin/error-preview";
import { MaintenanceForm } from "@/components/admin/maintenance-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Bakım modu" };

export default async function MaintenanceAdminPage() {
  const session = await requireRole(["admin"]);
  if (!session) return null;

  const { data } = await (await createClient()).from("site_maintenance").select("enabled, title, message").maybeSingle();

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Bakım modu</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Açıkken ziyaretçiler sitenin yerine bakım sayfasını görür. Yöneticiler ve editörler giriş yapmışsa siteyi normal şekilde kullanmaya devam eder.
      </p>

      {data ? (
        <MaintenanceForm enabled={data.enabled} title={data.title} message={data.message} />
      ) : (
        <p role="alert" className="mt-6 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          Bakım ayarı okunamadı. Veritabanı güncellemesi henüz uygulanmamış olabilir (npm run db:push).
        </p>
      )}

      <ErrorPreview />
    </div>
  );
}
