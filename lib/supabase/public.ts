import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { isSupabaseConfigured, publicSupabaseEnv } from "./env";

/**
 * Herkese açık sayfalar (blog, ana sayfa) için çerez kullanmayan istemci.
 * Oturum okumadığı için sayfalar statik/ISR kalabilir; erişim kuralları "ziyaretçi"
 * olarak uygulanır (ör. yalnızca yayınlanmış yazılar görünür).
 *
 * Next.js sunucuda fetch yanıtlarını önbelleğe alır; panel işlemleri ilgili sayfaları
 * revalidatePath ile yeniler. Anlık doğruluk gereken yerlerde (form doğrulaması gibi)
 * `{ fresh: true }` ile önbelleği atlayın; birden çok sayfada kullanılan veride `{ tags }` verip
 * revalidateTag ile yenileyin.
 */
export function createPublicClient(options: { fresh?: boolean; tags?: string[] } = {}) {
  const { url, publishableKey } = publicSupabaseEnv();
  const { fresh, tags } = options;
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: fresh
      ? { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) }
      : tags
        ? // Etiketli önbellek: panel işlemleri revalidateTag ile tüm sayfalarda birden yeniler
          { fetch: (input, init) => fetch(input, { ...init, next: { tags } }) }
        : undefined,
  });
}

export { isSupabaseConfigured };
