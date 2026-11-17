import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Google girişi (PKCE) buraya döner: ?code=… oturuma çevrilir, kullanıcı `next` sayfasına gider. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  // Google ekranında "İptal" ya da sağlayıcı hatası
  const providerError = searchParams.get("error");
  if (providerError) {
    const errorCode = searchParams.get("error_code");
    const hata = errorCode === "signup_disabled" ? "kayit-kapali" : providerError === "access_denied" ? "iptal" : "google";
    return NextResponse.redirect(new URL(`/giris?hata=${hata}&next=${encodeURIComponent(next)}`, origin));
  }

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL("/giris?hata=baglanti", origin));
}
