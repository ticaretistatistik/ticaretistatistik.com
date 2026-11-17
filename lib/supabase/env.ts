/**
 * Supabase ortam değişkenleri. Vercel Marketplace entegrasyonu bunları Vercel projesine
 * ekler; yerelde `vercel env pull .env.local` ile gelir.
 *
 * Değerler ilk kullanımda okunur; böylece değişkenler tanımlı değilken `next build`
 * modül yüklenirken bozulmaz.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} tanımlı değil. Yerelde "npx vercel env pull .env.local" çalıştırın; Vercel'de Supabase entegrasyonunun projeye bağlı olduğundan emin olun.`,
    );
  }
  return value;
}

/** Tarayıcıda da kullanılabilen herkese açık değerler (NEXT_PUBLIC_*). */
export function publicSupabaseEnv() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    publishableKey: required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
  };
}

/** Yalnızca sunucuda: tüm erişim kurallarını (RLS) atlayan gizli anahtar. */
export function secretSupabaseKey() {
  if (typeof window !== "undefined") {
    throw new Error("Supabase gizli anahtarı tarayıcıda kullanılamaz.");
  }
  return required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );
}
