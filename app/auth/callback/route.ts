import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { homeFor, safeNextPath } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Aynı e-postayla girişsiz yapılmış etkinlik kayıtlarını hesaba bağlar (Hesabım'da görünsün).
 * Yalnızca doğrulanmış e-postada; aynı etkinlikte hesabın zaten bir kaydı varsa o etkinlik atlanır.
 * Hata girişi engellemez.
 */
async function claimGuestRegistrations(user: User) {
  if (!user.email || !user.email_confirmed_at) return;
  try {
    const admin = createAdminClient();
    const email = user.email.toLowerCase();
    const [{ data: guest }, { data: own }] = await Promise.all([
      admin.from("event_registrations").select("id, event_uid").eq("email", email).is("profile_id", null),
      admin.from("event_registrations").select("event_uid").eq("profile_id", user.id),
    ]);
    const taken = new Set((own ?? []).map((row) => row.event_uid));
    const ids = (guest ?? []).filter((row) => !taken.has(row.event_uid)).map((row) => row.id);
    if (ids.length) await admin.from("event_registrations").update({ profile_id: user.id }).in("id", ids).is("profile_id", null);
  } catch (error) {
    console.error("Girişsiz etkinlik kayıtları hesaba bağlanamadı:", error instanceof Error ? error.message : error);
  }
}

/**
 * Google girişi (PKCE) buraya döner: ?code=… oturuma çevrilir, kullanıcı `next` sayfasına gider.
 * `next` yoksa panel ekibi yönetim paneline, diğerleri Hesabım sayfasına yönlendirilir.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "");
  const nextQuery = next ? `&next=${encodeURIComponent(next)}` : "";

  // Google ekranında "İptal" ya da sağlayıcı hatası
  const providerError = searchParams.get("error");
  if (providerError) {
    const errorCode = searchParams.get("error_code");
    const hata = errorCode === "signup_disabled" ? "kayit-kapali" : providerError === "access_denied" ? "iptal" : "google";
    return NextResponse.redirect(new URL(`/giris?hata=${hata}${nextQuery}`, origin));
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await claimGuestRegistrations(data.user);
      if (next) return NextResponse.redirect(new URL(next, origin));
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      return NextResponse.redirect(new URL(homeFor(profile?.role), origin));
    }
  }

  return NextResponse.redirect(new URL(`/giris?hata=baglanti${nextQuery}`, origin));
}
