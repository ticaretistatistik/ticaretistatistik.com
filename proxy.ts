import { NextResponse, type NextRequest } from "next/server";
import { maintenanceGate } from "@/lib/maintenance-gate";
import { updateSession } from "@/lib/supabase/middleware";

/** Oturumu yenilenen sayfalar; herkese açık sayfalar oturum okumaz ve statik kalır. */
const SESSION_PATHS = [/^\/yonetim(\/|$)/, /^\/giris\/?$/, /^\/hesabim(\/|$)/, /^\/mentor(\/|$)/, /^\/mentorluk\/(basvuru|mentor-ol)\/?$/, /^\/mezun-agi\/katil\/?$/, /^\/uyelik(\/|$)/, /^\/hata-onizleme\/?$/, /^\/etkinlikler\/[^/]+\/kayit\/?$/];

export async function proxy(request: NextRequest) {
  const maintenance = await maintenanceGate(request);
  if (maintenance) return maintenance;

  if (SESSION_PATHS.some((pattern) => pattern.test(request.nextUrl.pathname))) return updateSession(request);
  return NextResponse.next();
}

// Bakım modu tüm sayfaları kapsar; derleme çıktıları ve statik dosyalar hariç tutulur.
export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|ttf|otf|woff2?|css|js|map|txt|xml|webmanifest|pdf|zip|csv|md|mp4|webm)$).*)"],
};
