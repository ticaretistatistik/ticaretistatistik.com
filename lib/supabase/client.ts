import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { publicSupabaseEnv } from "./env";

/** Tarayıcı (client component) tarafı Supabase istemcisi; yalnızca herkese açık anahtarı kullanır. */
export function createClient() {
  const { url, publishableKey } = publicSupabaseEnv();
  return createBrowserClient<Database>(url, publishableKey);
}
