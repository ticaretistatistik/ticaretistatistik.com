import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CertificateStudio, type StudioSource } from "@/components/admin/certificate/certificate-studio";
import { requireRole } from "@/lib/auth";
import { emailServiceInfo } from "@/lib/email/send";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Katılım belgeleri" };

// Belgeleri e-postayla gönderen server action bu süreyi kullanır
export const maxDuration = 300;

const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

/** Etkinlik kaydından gelindiyse yoklamada giriş yapanları stüdyonun okuyacağı tabloya çevirir. */
async function sourceFor(uid: string): Promise<StudioSource | null> {
  const supabase = await createClient();
  const [{ data: form }, { data: rows }] = await Promise.all([
    supabase.from("event_forms").select("title, starts_at, location").eq("event_uid", uid).maybeSingle(),
    supabase.from("event_registrations").select("full_name, email, department, class_year").eq("event_uid", uid).not("checked_in_at", "is", null).order("full_name"),
  ]);
  if (!form) return null;
  const people = rows ?? [];
  return {
    label: `${form.title} · yoklamada giriş yapan ${people.length} kişi`,
    eventName: form.title,
    eventDate: dateFormat.format(new Date(form.starts_at)),
    eventPlace: form.location ?? "",
    sheet: {
      name: "Katılımcılar",
      columnCount: 4,
      rows: [["Ad Soyad", "E-posta", "Bölüm", "Sınıf"], ...people.map((row) => [row.full_name, row.email ?? "", row.department ?? "", row.class_year ?? ""])],
    },
  };
}

export default async function CertificatesPage(props: { searchParams: Promise<{ etkinlik?: string }> }) {
  const [session, searchParams] = await Promise.all([requireRole(["admin", "editor"]), props.searchParams]);
  if (!session) return null;
  const uid = searchParams.etkinlik?.slice(0, 300);
  const source = uid ? await sourceFor(uid) : null;

  return (
    <div>
      {source && uid && (
        <Link href={`/yonetim/etkinlikler/${encodeURIComponent(uid)}?sekme=kayit`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Etkinlik kayıtları
        </Link>
      )}
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Katılım belgeleri</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        {source
          ? "Katılımcı listesi etkinlik yoklamasından geldi. Belge metnini düzenle; her katılımcı için sitenin renkleri ve logosuyla bir PDF hazırlanır. Hepsini ZIP olarak indirebilir ya da herkese kendi belgesini e-postayla gönderebilirsin."
          : "Etkinlik katılımcı listesini Excel olarak yükle, hangi satır ve sütunların kullanılacağını seç, belge metnini düzenle; her katılımcı için sitenin renkleri ve logosuyla bir PDF hazırlanır. Hepsini ZIP olarak indirebilir ya da herkese kendi belgesini e-postayla gönderebilirsin. Yüklenen liste veritabanına kaydedilmez."}
      </p>
      <div className="mt-8">
        <CertificateStudio key={uid ?? "dosya"} source={source ?? undefined} mail={{ service: emailServiceInfo(), ownEmail: session.user.email ?? null }} />
      </div>
    </div>
  );
}
