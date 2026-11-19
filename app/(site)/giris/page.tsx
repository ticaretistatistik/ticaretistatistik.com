import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getSession, homeFor, safeNextPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Giriş",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  baglanti: "Giriş tamamlanamadı. Lütfen tekrar dene.",
  iptal: "Google ile giriş iptal edildi.",
  google: "Google ile giriş yapılamadı. Lütfen tekrar dene.",
  "google-kapali": "Google ile giriş henüz etkinleştirilmedi.",
  "kayit-kapali": "Bu Google hesabıyla henüz kayıt yok ve yeni kayıtlar şu an kapalı. Topluluk yönetimine yaz.",
};

export default async function LoginPage(props: { searchParams: Promise<{ next?: string; hata?: string }> }) {
  const searchParams = await props.searchParams;
  // next yoksa girişten sonra role göre yönlendirilir (panel ekibi → /yonetim, diğerleri → /hesabim)
  const next = safeNextPath(searchParams.next, "");
  const session = await getSession();
  if (session) redirect(next || homeFor(session.profile?.role));
  const forPanel = next.startsWith("/yonetim");

  return (
    <section className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_30%,black_10%,transparent_70%)]"
      />
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-2xl shadow-black/[0.05] dark:shadow-black/50 md:p-10">
        <img src="/img/logo-lacivert.png" alt="" width={602} height={273} className="h-10 w-auto dark:hidden" />
        <img src="/img/logo-beyaz.png" alt="" width={602} height={273} className="hidden h-10 w-auto dark:block" />
        <h1 className="mt-8 font-serif text-3xl font-normal text-foreground">{forPanel ? "Yönetim paneli" : "Giriş yap"}</h1>
        <p className="mb-8 mt-2 text-sm leading-relaxed text-muted-foreground">
          {forPanel
            ? "Blog yazılarını ve site içeriğini yönetmek için Google hesabınla giriş yap. Panel erişimi yöneticiler tarafından verilir."
            : "Mentörlük programına başvurmak, başvurunu takip etmek ya da mentör panelini kullanmak için Google hesabınla giriş yap."}
        </p>
        <LoginForm next={next} error={searchParams.hata ? ERRORS[searchParams.hata] : undefined} />
      </div>
    </section>
  );
}
