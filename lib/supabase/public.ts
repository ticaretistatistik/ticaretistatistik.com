import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { isSupabaseConfigured, publicSupabaseEnv } from "./env";

/**
 * Herkese açık sayfalar (blog, ana sayfa) için çerez kullanmayan istemci.
 * Oturum okumadığı için sayfalar statik/ISR kalabilir; erişim kuralları "ziyaretçi"
 * olarak uygulanır (ör. yalnızca yayınlanmış yazılar görünür).
 */
export function createPublicClient() {
  const { url, publishableKey } = publicSupabaseEnv();
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export { isSupabaseConfigured };
