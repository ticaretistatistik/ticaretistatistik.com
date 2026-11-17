/**
 * Cloudflare Turnstile (robot doğrulaması).
 * Anahtarlar: NEXT_PUBLIC_TURNSTILE_SITE_KEY ve TURNSTILE_SECRET_KEY.
 * Geliştirmede anahtar yoksa Cloudflare'in her zaman geçen test anahtarları kullanılır;
 * canlıda anahtar yoksa doğrulama başarısız sayılır (form kapalı kalır, açık kapı bırakılmaz).
 */
const TEST_SITE_KEY = "1x00000000000000000000AA";
const TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";
const isDev = process.env.NODE_ENV !== "production";

export function turnstileSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || (isDev ? TEST_SITE_KEY : null);
}

export async function verifyTurnstile(token: string, ip?: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY || (isDev ? TEST_SECRET_KEY : null);
  if (!secret || !token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, cache: "no-store" });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}
