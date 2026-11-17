import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Oturum gerektiren sayfalar (yönetim paneli ve mentörlük hesap sayfaları). */
const PROTECTED = [/^\/yonetim(\/|$)/, /^\/hesabim(\/|$)/, /^\/mentor(\/|$)/, /^\/mentorluk\/(basvuru|mentor-ol)(\/|$)/, /^\/mezun-agi\/katil(\/|$)/];

/**
 * Oturum çerezlerini yeniler ve korunan sayfalara oturumsuz girişi /giris'e yönlendirir.
 * Rol kontrolü (admin/editör/yazar, mentör) sayfa düzeyinde yapılır.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([header, value]) => response.headers.set(header, value));
      },
    },
  });

  // getUser() token'ı Supabase'e doğrulatır; getSession() yerine bunu kullanın.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && PROTECTED.some((pattern) => pattern.test(request.nextUrl.pathname))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/giris";
    loginUrl.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(loginUrl);
  }

  return response;
}
