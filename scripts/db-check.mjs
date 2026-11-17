// Supabase bağlantısını ve erişim kurallarını (RLS) doğrular. Hiçbir anahtarı yazdırmaz.
// Kullanım: npm run db:check
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !publishable || !secret) {
  console.error("Supabase değişkenleri eksik. Önce: npx vercel env pull .env.local");
  process.exit(1);
}

const anon = createClient(url, publishable, { auth: { persistSession: false } });
const admin = createClient(url, secret, { auth: { persistSession: false } });

let failed = false;
const check = (ok, label, detail = "") => {
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed = true;
};

const region = process.env.POSTGRES_URL?.match(/aws-\d+-([a-z]+-[a-z]+-\d)\.pooler/)?.[1];
check(region === "eu-central-1", "Veritabanı Frankfurt'ta (eu-central-1)", region ?? "bölge okunamadı");

// 1) Ziyaretçi yayınlanmış yazıları okuyabilir (şu an boş liste beklenir)
const read = await anon.from("posts").select("id, status").limit(5);
check(!read.error, "Ziyaretçi posts tablosunu okuyabiliyor", read.error?.message ?? `${read.data.length} yayınlanmış yazı`);
check(!read.error && read.data.every((row) => row.status === "published"), "Ziyaretçi yalnızca yayınlanmış yazıları görüyor");

// 2) Ziyaretçi yazı ekleyemez (RLS engellemeli)
const write = await anon.from("posts").insert({ slug: "rls-testi", title: "RLS testi" }).select();
check(Boolean(write.error), "Ziyaretçinin yazı eklemesi engelleniyor", write.error ? `kod ${write.error.code}` : "ENGELLENMEDİ!");
if (!write.error) await admin.from("posts").delete().eq("slug", "rls-testi");

// 3) Ziyaretçi profilleri göremez
const profiles = await anon.from("profiles").select("id").limit(1);
check(!profiles.error && profiles.data.length === 0, "Ziyaretçi profilleri göremiyor");

// 4) Gizli anahtarla tablolara erişim
const adminCount = await admin.from("posts").select("id", { count: "exact", head: true });
check(!adminCount.error, "Gizli anahtarla posts tablosuna erişim", adminCount.error?.message ?? `toplam ${adminCount.count} yazı`);
const profileCount = await admin.from("profiles").select("id", { count: "exact", head: true });
check(!profileCount.error, "Gizli anahtarla profiles tablosuna erişim", profileCount.error?.message ?? `toplam ${profileCount.count} profil`);

process.exit(failed ? 1 : 0);
