// blog/ klasöründeki MDX/Markdown yazıları ve blog/authors.yml'i Supabase'e aktarır.
// Tekrar çalıştırılabilir: aynı slug'daki yazıyı ve aynı anahtarlı yazarı günceller.
//
//   npm run blog:import -- --dry-run   → hiçbir şey yazmadan ne yapılacağını gösterir
//   npm run blog:import                → aktarır
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import matter from "gray-matter";
import { createClient } from "@supabase/supabase-js";

const DRY = process.argv.includes("--dry-run");
const BLOG_DIR = join(process.cwd(), "blog");
const BUCKET = "media";
const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !secret) {
  console.error("Supabase değişkenleri eksik. Önce: npx vercel env pull .env.local");
  process.exit(1);
}
const supabase = createClient(url, secret, { auth: { persistSession: false } });

const TRUNCATE_MARKER = /^\s*(<!--\s*truncate\s*-->|\{\/\*\s*truncate\s*\*\/\})\s*$/im;

/** MDX'e özgü ve ham HTML parçalarını sade Markdown'a çevirir. */
function toMarkdown(body) {
  return (
    body
      // <Callout title="X">…</Callout> → alıntı kutusu
      .replace(/<Callout(?:\s+title="([^"]*)")?\s*>\s*([\s\S]*?)\s*<\/Callout>/g, (_, title, inner) => {
        const lines = inner.trim().split("\n").map((line) => `> ${line}`.trimEnd());
        return (title ? [`> **${title}**`, ">", ...lines] : lines).join("\n");
      })
      // <p …>…<a href="X">Y</a>…</p> → italik satır içi bağlantı
      .replace(/<p[^>]*>\s*([\s\S]*?)\s*<\/p>/g, (_, inner) => {
        const text = inner
          .replace(/<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, "[$2]($1)")
          .replace(/\s+/g, " ")
          .trim();
        return `*${text}*`;
      })
      // "devamını oku" işaretleri ve diğer HTML/MDX yorumları
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/** İşaretten önceki bölümden düz metin özet üretir. */
function excerptFrom(body) {
  const head = body.split(TRUNCATE_MARKER)[0] ?? "";
  const text = head
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/[*_`>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 220) return text || null;
  return `${text.slice(0, 217).replace(/\s+\S*$/, "")}…`;
}

async function uploadAsset(slug, folder, file) {
  const path = `blog/${slug}/${file}`;
  if (!DRY) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, readFileSync(join(folder, file)), { contentType: MIME[extname(file).toLowerCase()], upsert: true });
    if (error) throw new Error(`${path} yüklenemedi: ${error.message}`);
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// ---------------------------------------------------------------------------
// 1) Yazarlar
// ---------------------------------------------------------------------------
const authorsData = matter(`---\n${readFileSync(join(BLOG_DIR, "authors.yml"), "utf8")}\n---\n`).data;
const authorRows = Object.entries(authorsData).map(([key, author]) => ({
  key,
  name: author.name,
  title: author.title ?? null,
  url: author.url ?? null,
  image_url: author.image_url ?? null,
}));
console.log(`Yazarlar: ${authorRows.map((row) => row.key).join(", ")}`);
if (!DRY) {
  const { error } = await supabase.from("authors").upsert(authorRows, { onConflict: "key" });
  if (error) throw new Error(`Yazarlar aktarılamadı: ${error.message}`);
}
const authorKeys = new Set(authorRows.map((row) => row.key));

// ---------------------------------------------------------------------------
// 2) Yazılar
// ---------------------------------------------------------------------------
const folders = readdirSync(BLOG_DIR).filter((name) => statSync(join(BLOG_DIR, name)).isDirectory() && /^\d{4}-\d{2}-\d{2}-/.test(name));
let assetCount = 0;

for (const slug of folders.sort()) {
  const folder = join(BLOG_DIR, slug);
  const file = ["index.md", "index.mdx"].map((name) => join(folder, name)).find(existsSync);
  if (!file) continue;

  const { data: meta, content: raw } = matter(readFileSync(file, "utf8"));
  let content = toMarkdown(raw);

  // Göreli dosyalar (./gorsel.png, ./dergi.pdf) ve frontmatter kapağı → depolama
  const referenced = new Set([...content.matchAll(/\(\.\/([^)\s]+)\)/g)].map((match) => match[1]));
  if (meta.cover) referenced.add(String(meta.cover).replace(/^\.\//, ""));
  const urls = {};
  for (const asset of referenced) {
    if (!existsSync(join(folder, asset)) || !MIME[extname(asset).toLowerCase()]) {
      console.warn(`  ! ${slug}: ${asset} bulunamadı veya desteklenmiyor, atlandı`);
      continue;
    }
    urls[asset] = await uploadAsset(slug, folder, asset);
    content = content.split(`(./${asset})`).join(`(${urls[asset]})`);
    assetCount += 1;
  }

  const unknownAuthors = (meta.authors ?? []).filter((key) => !authorKeys.has(key));
  if (unknownAuthors.length) console.warn(`  ! ${slug}: bilinmeyen yazar(lar): ${unknownAuthors.join(", ")}`);

  const row = {
    slug,
    title: meta.title,
    description: meta.description ?? excerptFrom(raw),
    content,
    cover_url: meta.cover ? urls[String(meta.cover).replace(/^\.\//, "")] ?? null : null,
    tags: meta.tags ?? [],
    author_keys: meta.authors ?? [],
    status: "published",
    published_at: `${slug.slice(0, 10)}T09:00:00+03:00`,
  };

  console.log(`• ${slug}\n  "${row.title}" · ${Object.keys(urls).length} dosya · özet ${row.description ? `${row.description.length} karakter` : "yok"}`);
  if (!DRY) {
    const { error } = await supabase.from("posts").upsert(row, { onConflict: "slug" });
    if (error) throw new Error(`${slug} aktarılamadı: ${error.message}`);
  }
}

console.log(`\n${DRY ? "[KURU ÇALIŞTIRMA] " : ""}${folders.length} yazı, ${authorRows.length} yazar, ${assetCount} dosya ${DRY ? "aktarılacak" : "aktarıldı"}.`);
