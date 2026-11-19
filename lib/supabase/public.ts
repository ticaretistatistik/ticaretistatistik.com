import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { isSupabaseConfigured, publicSupabaseEnv } from "./env";

/**
 * Herkese açık sayfalar (blog, ana sayfa) için çerez kullanmayan istemci.
 * Oturum okumadığı için sayfalar statik/ISR kalabilir; erişim kuralları "ziyaretçi"
 * olarak uygulanır (ör. yalnızca yayınlanmış yazılar görünür).
 *
 * Statik/ISR sayfalar derlemede ve yenileme süresi dolunca veriyi çeker; panel işlemleri ilgili
 * sayfaları revalidatePath ile yeniler. Anlık doğruluk gereken yerlerde (form doğrulaması gibi)
 * `{ fresh: true }` ile önbelleği atlayın; birden çok sayfada kullanılan veride `{ tags }` verin:
 * yanıt etiketle önbelleğe alınır ve panel işlemi updateTag ile hepsini birden yeniler.
 */
export function createPublicClient(options: { fresh?: boolean; tags?: string[] } = {}) {
  const { url, publishableKey } = publicSupabaseEnv();
  const { fresh, tags } = options;
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: fresh
      ? { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) }
      : tags
        ? // Etiketli önbellek: panel işlemleri updateTag ile tüm sayfalarda birden yeniler.
          // Next 15+ fetch'i varsayılan olarak önbelleğe almadığından açıkça istenir.
          { fetch: (input, init) => fetch(input, { ...init, cache: "force-cache", next: { tags } }) }
        : undefined,
  });
}

export { isSupabaseConfigured };
