import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { publicSupabaseEnv, secretSupabaseKey } from "./env";

/**
 * YALNIZCA SUNUCUDA: gizli anahtarla çalışan, erişim kurallarını (RLS) atlayan istemci.
 * Zamanlanmış eşitleme, içe aktarma betikleri gibi kullanıcı oturumu olmayan işler için.
 * Kullanıcı isteğine yanıt veren kodda `lib/supabase/server.ts` tercih edin.
 */
export function createAdminClient() {
  const { url } = publicSupabaseEnv();
  return createClient<Database>(url, secretSupabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
