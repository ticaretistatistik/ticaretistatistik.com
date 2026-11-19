"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth";
import { publicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function siteOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

/** Supabase'de bir giriş sağlayıcısının (ör. Google) açık olup olmadığını döndürür. */
async function isProviderEnabled(provider: string) {
  try {
    const { url, publishableKey } = publicSupabaseEnv();
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: publishableKey }, next: { revalidate: 60 } });
    if (!response.ok) return false;
    const settings = (await response.json()) as { external?: Record<string, boolean> };
    return Boolean(settings.external?.[provider]);
  } catch {
    return false;
  }
}

/** Google hesabıyla giriş: Google'ın onay ekranına yönlendirir, dönüş /auth/callback'e gelir. */
export async function signInWithGoogle(formData: FormData) {
  const next = safeNextPath(String(formData.get("next") ?? ""), "");
  const nextQuery = next ? `next=${encodeURIComponent(next)}` : "";
  const back = (hata: string) => `/giris?hata=${hata}${nextQuery ? `&${nextQuery}` : ""}`;

  // Sağlayıcı kapalıyken kullanıcıyı Supabase'in ham hata sayfasına göndermemek için
  if (!(await isProviderEnabled("google"))) redirect(back("google-kapali"));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await siteOrigin()}/auth/callback${nextQuery ? `?${nextQuery}` : ""}`,
      // Birden fazla Google hesabı açıksa hangisiyle girileceğini sor
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect(back("google"));
  redirect(data.url);
}
