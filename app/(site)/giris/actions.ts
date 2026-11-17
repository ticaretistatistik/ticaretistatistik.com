"use server";

import { headers } from "next/headers";
import { safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  status: "idle" | "sent" | "error";
  message?: string;
  email?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function siteOrigin() {
  const h = headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

/** E-postaya tek kullanımlık giriş bağlantısı gönderir. */
export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const next = safeNextPath(String(formData.get("next") ?? ""));

  if (!EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Geçerli bir e-posta adresi yazın.", email };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });

  if (error) {
    const rateLimited = error.status === 429 || /seconds|rate limit/i.test(error.message);
    return {
      status: "error",
      email,
      message: rateLimited
        ? "Çok sık deneme yapıldı. Bir süre bekleyip tekrar deneyin."
        : "Bağlantı gönderilemedi. Lütfen biraz sonra tekrar deneyin.",
    };
  }

  return { status: "sent", email };
}
