import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Oturum gerektiren sayfalar (yönetim paneli ve mentörlük hesap sayfaları). */
const PROTECTED = [/^\/yonetim(\/|$)/, /^\/hesabim(\/|$)/, /^\/mentor(\/|$)/, /^\/mentorluk\/(basvuru|mentor-ol)(\/|$)/, /^\/mezun-agi\/katil(\/|$)/, /^\/uyelik(\/|$)/];

/** İstek çerezleriyle çalışan istemci; yenilenen oturum çerezleri `response()` yanıtına yazılır. */
function createSessionClient(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  let response = NextResponse.next({ request });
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

  return { supabase, response: () => response };
}

/**
 * Oturum çerezlerini yeniler ve korunan sayfalara oturumsuz girişi /giris'e yönlendirir.
 * Rol kontrolü (admin/editör/yazar, mentör) sayfa düzeyinde yapılır.
 */
export async function updateSession(request: NextRequest) {
  const session = createSessionClient(request);
  if (!session) return NextResponse.next({ request });

  // getUser() token'ı Supabase'e doğrulatır; getSession() yerine bunu kullanın.
  const {
    data: { user },
  } = await session.supabase.auth.getUser();

  if (!user && PROTECTED.some((pattern) => pattern.test(request.nextUrl.pathname))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/giris";
    loginUrl.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(loginUrl);
  }

  return session.response();
}

/** Bakım modunda siteyi görebilecek kullanıcıyı (yönetici, editör) belirler. */
export async function readStaffAccess(request: NextRequest) {
  const hasSessionCookie = request.cookies.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
  const session = hasSessionCookie ? createSessionClient(request) : null;
  if (!session) return { isStaff: false, response: NextResponse.next({ request }) };

  const {
    data: { user },
  } = await session.supabase.auth.getUser();
  if (!user) return { isStaff: false, response: session.response() };

  const { data: profile } = await session.supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { isStaff: profile?.role === "admin" || profile?.role === "editor", response: session.response() };
}
