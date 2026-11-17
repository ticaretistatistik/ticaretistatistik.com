// projeler/*/index.mdx dosyalarını Supabase'deki projects tablosuna aktarır ve
// lib/team.ts'teki ekip üyelerini kişi listesine (authors) ekler.
// Tekrar çalıştırmak güvenlidir: projeler slug'a göre güncellenir, var olan kişilere dokunulmaz.
//
//   npm run projects:import -- --dry-run   (yalnızca ne yapılacağını yazdırır)
//   npm run projects:import
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, extname, basename } from "node:path";
import matter from "gray-matter";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const DRY = process.argv.includes("--dry-run");
const ROOT = process.cwd();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error("Supabase değişkenleri eksik. Önce: npx vercel env pull .env.local");
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false } });

const TR = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const slugify = (text) =>
  text
    .replace(/[çğıİöşüâîû]/g, (c) => TR[c] ?? c)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const isoDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value ? String(value).slice(0, 10) : null);
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" };

// ---------------------------------------------------------------------
// 1) Ekip üyelerini kişi listesine ekle (lib/team.ts derlenip okunur)
// ---------------------------------------------------------------------
const teamSource = ts.transpileModule(readFileSync(join(ROOT, "lib/team.ts"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { teamMembers } = await import(`data:text/javascript;base64,${Buffer.from(teamSource).toString("base64")}`);

const { data: existingPeople, error: peopleError } = await db.from("authors").select("key");
if (peopleError) throw peopleError;
const knownKeys = new Set(existingPeople.map((person) => person.key));

const newPeople = teamMembers
  .map((member) => ({
    key: slugify(member.name).replace(/-/g, ""),
    name: member.name,
    title: member.role,
    url: member.linkedin ?? member.github ?? member.website ?? null,
    image_url: member.image ?? null,
  }))
  .filter((person) => !knownKeys.has(person.key));

console.log(`Kişiler: ${teamMembers.length} ekip üyesi, ${newPeople.length} tanesi listeye yeni eklenecek.`);
for (const person of newPeople) console.log(`  + ${person.key} — ${person.name} (${person.title})`);
if (!DRY && newPeople.length) {
  const { error } = await db.from("authors").insert(newPeople);
  if (error) throw error;
}
newPeople.forEach((person) => knownKeys.add(person.key));

// ---------------------------------------------------------------------
// 2) Projeler
// ---------------------------------------------------------------------
const folders = readdirSync(join(ROOT, "projeler"), { withFileTypes: true }).filter((entry) => entry.isDirectory());

for (const folder of folders) {
  const dir = join(ROOT, "projeler", folder.name);
  const file = ["index.mdx", "index.md"].map((name) => join(dir, name)).find(existsSync);
  if (!file) continue;

  const { data: fm, content } = matter(readFileSync(file, "utf8"));
  const slug = folder.name;

  let coverUrl = null;
  if (typeof fm.cover === "string" && fm.cover.startsWith("./")) {
    const local = join(dir, fm.cover.slice(2));
    const path = `projeler/${slug}/${basename(local)}`;
    if (!DRY) {
      const { error } = await db.storage
        .from("media")
        .upload(path, readFileSync(local), { contentType: MIME[extname(local).toLowerCase()] ?? "application/octet-stream", upsert: true });
      if (error) throw new Error(`${path}: ${error.message}`);
    }
    coverUrl = db.storage.from("media").getPublicUrl(path).data.publicUrl;
  }

  const survey = fm.survey ? Object.fromEntries(Object.entries(fm.survey).filter(([, value]) => value !== undefined && value !== null)) : null;
  const row = {
    slug,
    title: fm.title,
    summary: fm.summary ?? "",
    content: content.trim(),
    type: fm.type,
    status: fm.status,
    start_date: isoDate(fm.date),
    end_date: isoDate(fm.endDate),
    cover_url: coverUrl,
    tags: fm.tags ?? [],
    links: fm.links ?? [],
    survey,
    results: (fm.results ?? []).map((result) => ({ unit: "%", ...result })),
    publish_status: fm.draft ? "draft" : "published",
  };

  const members = (fm.authors ?? []).filter((key) => knownKeys.has(key));
  const missing = (fm.authors ?? []).filter((key) => !knownKeys.has(key));
  console.log(
    `${DRY ? "[deneme] " : ""}${slug}: ${row.type}/${row.status}, ${row.publish_status}, ${members.length} kişi${coverUrl ? ", kapak" : ""}${missing.length ? ` (bulunamayan: ${missing.join(", ")})` : ""}`,
  );
  if (DRY) continue;

  const { data: saved, error } = await db.from("projects").upsert(row, { onConflict: "slug" }).select("id").single();
  if (error) throw new Error(`${slug}: ${error.message}`);

  // Gizli anahtarla erişim kurallarını atlayarak ekibi yeniden yaz
  const { error: deleteError } = await db.from("project_members").delete().eq("project_id", saved.id);
  if (deleteError) throw deleteError;
  if (members.length) {
    const { error: memberError } = await db
      .from("project_members")
      .insert(members.map((key, position) => ({ project_id: saved.id, person_key: key, position })));
    if (memberError) throw memberError;
  }
}

console.log(DRY ? "\nDeneme bitti; hiçbir şey yazılmadı." : "\nAktarım tamamlandı.");
