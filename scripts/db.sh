#!/bin/sh
# Supabase veritabanı komutları. .env.local'deki POSTGRES_URL_NON_POOLING ile çalışır
# (npm script'leri dotenv-cli ile yükler). Bağlantı adresi hiçbir yere yazdırılmaz.
#
#   npm run db:push              → supabase/migrations içindeki yeni dosyaları uygular
#   npm run db:push -- --dry-run → yalnızca neyin uygulanacağını gösterir
#   npm run db:types             → lib/supabase/database.types.ts dosyasını şemadan üretir
set -eu

if [ -z "${POSTGRES_URL_NON_POOLING:-}" ]; then
  echo "POSTGRES_URL_NON_POOLING tanımlı değil. Önce: npx vercel env pull .env.local" >&2
  exit 1
fi

# Vercel'in eklediği ek sorgu parametrelerini at; yalnızca SSL'i zorunlu tut.
DB_URL="${POSTGRES_URL_NON_POOLING%%\?*}?sslmode=require"

cmd="${1:-}"
[ $# -gt 0 ] && shift

case "$cmd" in
  push) exec npx supabase db push --remote="$DB_URL" "$@" ;;
  types) npx supabase gen types typescript --remote="$DB_URL" --schema public > lib/supabase/database.types.ts ;;
  *) echo "Kullanım: sh scripts/db.sh push|types [seçenekler]" >&2; exit 1 ;;
esac
