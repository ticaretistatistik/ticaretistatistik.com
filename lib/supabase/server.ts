import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { publicSupabaseEnv } from "./env";

/**
 * Sunucu bileşenleri, Server Action'lar ve Route Handler'lar için Supabase istemcisi.
 * Oturum çerezlerini okur; erişim kuralları (RLS) giriş yapan kullanıcıya göre uygulanır.
 * Her istekte yeniden oluşturun — istemciyi istekler arasında paylaşmayın.
 */
export async function createClient() {
  const { url, publishableKey } = publicSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Sunucu bileşeninden çağrıldığında çerez yazılamaz; oturum yenilemesini
          // proxy (proxy.ts) üstlenir. Server Action / Route Handler içinde yazma çalışır.
        }
      },
    },
  });
}
