import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Yalnızca oturum gerektiren sayfalarda çalışır; herkese açık sayfalar etkilenmez.
export const config = {
  matcher: ["/yonetim/:path*", "/giris", "/hesabim/:path*", "/mentor/:path*", "/mentorluk/basvuru", "/mentorluk/mentor-ol", "/mezun-agi/katil"],
};
