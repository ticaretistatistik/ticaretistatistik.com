// Bir kullanıcının panel rolünü e-postasıyla değiştirir (gizli anahtarla; yalnızca yerelde kullanın).
// Kullanıcı önce /giris sayfasından bir kez giriş yapmış olmalıdır.
//
//   npm run role -- ad@ornek.com admin    (admin | editor | author | yok)
import { createClient } from "@supabase/supabase-js";

const [email, rawRole] = process.argv.slice(2);
const ROLES = ["admin", "editor", "author", "yok"];
if (!email || !ROLES.includes(rawRole)) {
  console.error("Kullanım: npm run role -- <e-posta> <admin|editor|author|yok>");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error("Supabase değişkenleri eksik. Önce: npx vercel env pull .env.local");
  process.exit(1);
}
const supabase = createClient(url, secret, { auth: { persistSession: false } });

let user = null;
for (let page = 1; !user; page += 1) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  user = data.users.find((candidate) => candidate.email?.toLowerCase() === email.toLowerCase()) ?? null;
  if (data.users.length < 200) break;
}
if (!user) {
  console.error(`${email} bulunamadı. Kişinin önce /giris sayfasından giriş yapması gerekiyor.`);
  process.exit(1);
}

const role = rawRole === "yok" ? null : rawRole;
const { error } = await supabase.from("profiles").update({ role }).eq("id", user.id);
if (error) throw error;
console.log(`✓ ${email} → ${role ?? "rol yok"}`);
