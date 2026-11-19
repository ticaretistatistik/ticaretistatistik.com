import { NextResponse, type NextRequest } from "next/server";
import { homeFor, safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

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
      if (next) return NextResponse.redirect(new URL(next, origin));
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      return NextResponse.redirect(new URL(homeFor(profile?.role), origin));
    }
  }

  return NextResponse.redirect(new URL(`/giris?hata=baglanti${nextQuery}`, origin));
}
