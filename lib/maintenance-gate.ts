import { NextResponse, type NextRequest } from "next/server";
import { MAINTENANCE_CACHE_SECONDS, MAINTENANCE_DEFAULTS, renderMaintenancePage, type MaintenanceState } from "@/lib/maintenance";
import { readStaffAccess } from "@/lib/supabase/middleware";

/** Bakım sırasında da açık kalan yollar: ekip giriş yapıp bakımı kapatabilsin. */
const ALWAYS_OPEN = [/^\/yonetim(\/|$)/, /^\/giris\/?$/, /^\/auth(\/|$)/, /^\/api\/cron(\/|$)/];

const READ_TIMEOUT_MS = 1500;
const OPEN_STATE: MaintenanceState = { enabled: false, ...MAINTENANCE_DEFAULTS };

let cached: { state: MaintenanceState; expires: number } | null = null;

/**
 * Bakım durumunu okur; her sunucu örneği en fazla 15 sn'de bir veritabanına gider.
 * Okuma başarısız olursa son bilinen durum korunur, hiç bilgi yoksa site açık kalır:
 * veritabanındaki bir aksaklık tek başına siteyi kapatmamalı.
 */
async function readMaintenanceState(): Promise<MaintenanceState> {
  if (cached && cached.expires > Date.now()) return cached.state;

  let state = cached?.state ?? OPEN_STATE;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && key) {
    try {
      const response = await fetch(`${url}/rest/v1/site_maintenance?select=enabled,title,message&limit=1`, {
        headers: { apikey: key },
        cache: "no-store",
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      });
      if (response.ok) {
        const [row] = (await response.json()) as MaintenanceState[];
        if (row) state = row;
      }
    } catch {
      // Zaman aşımı ya da ağ hatası: son bilinen durumla devam edilir
    }
  }

  cached = { state, expires: Date.now() + MAINTENANCE_CACHE_SECONDS * 1000 };
  return state;
}

function closedResponse(request: NextRequest, state: MaintenanceState) {
  const headers = { "Cache-Control": "no-store", "Retry-After": "1800" };
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "bakim" }, { status: 503, headers });
  }
  return new NextResponse(renderMaintenancePage(state), {
    status: 503,
    headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
  });
}

/**
 * Bakım açıksa isteğe verilecek yanıtı döndürür: ziyaretçiye 503 bakım sayfası,
 * yönetici ve editöre normal site. Bakım kapalıysa ya da yol açıksa null döner.
 */
export async function maintenanceGate(request: NextRequest) {
  if (ALWAYS_OPEN.some((pattern) => pattern.test(request.nextUrl.pathname))) return null;

  const state = await readMaintenanceState();
  if (!state.enabled) return null;

  const { isStaff, response } = await readStaffAccess(request);
  if (isStaff) return response;

  // Yenilenen oturum çerezleri kaybolmasın; yoksa kullanıcının oturumu düşebilir
  const closed = closedResponse(request, state);
  response.cookies.getAll().forEach((cookie) => closed.cookies.set(cookie));
  return closed;
}
