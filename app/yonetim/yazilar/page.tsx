import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, FilePlus2, PenLine } from "lucide-react";
import { POST_STATUS_META, PostStatusPill } from "@/components/admin/post-status";
import { requireRole } from "@/lib/auth";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Yazılar" };

type PostStatus = Database["public"]["Enums"]["post_status"];
const FILTERS: (PostStatus | "tumu")[] = ["tumu", "draft", "review", "published", "archived"];

const updatedFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

export default async function PostsPage(props: { searchParams: Promise<{ durum?: string; silindi?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireRole();
  if (!session) return null;

  const supabase = await createClient();
  let query = supabase
    .from("posts")
    .select("id, slug, title, status, updated_at, published_at")
    .order("updated_at", { ascending: false });
  // Yazarlar yalnızca kendi yazılarını görür (yayınlanmış başka yazılar herkese açık olsa da panelde listelenmez)
  if (session.role === "author") query = query.eq("created_by", session.user.id);
  const { data: posts } = await query;

  const all = posts ?? [];
  const filter = FILTERS.includes(searchParams.durum as PostStatus) ? (searchParams.durum as PostStatus) : "tumu";
  const visible = filter === "tumu" ? all : all.filter((post) => post.status === filter);
  const count = (status: PostStatus | "tumu") => (status === "tumu" ? all.length : all.filter((post) => post.status === status).length);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Blog yazıları</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {session.role === "author" ? "Kendi yazıların. Yayın için bir editörün onayı gerekir." : "Tüm yazılar; yayınladığın değişiklikler sitede hemen görünür."}
          </p>
        </div>
        <Link
          href="/yonetim/yazilar/yeni"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <FilePlus2 className="h-4 w-4" />
          Yeni yazı
        </Link>
      </div>

      {searchParams.silindi && (
        <p role="status" className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          Yazı silindi.
        </p>
      )}

      <nav aria-label="Duruma göre filtrele" className="mt-8 flex flex-wrap gap-2">
        {FILTERS.map((status) => (
          <Link
            key={status}
            href={status === "tumu" ? "/yonetim/yazilar" : `/yonetim/yazilar?durum=${status}`}
            aria-current={filter === status ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors",
              filter === status ? "border-brand-accent bg-brand-accent text-brand-accent-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {status === "tumu" ? "Tümü" : POST_STATUS_META[status].label}
            <span className="font-mono text-[11px] opacity-70">{count(status)}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        {visible.length ? (
          <ul className="divide-y divide-border">
            {visible.map((post) => (
              <li key={post.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 md:px-6">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/yonetim/yazilar/${post.id}`}
                    className="line-clamp-1 font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  >
                    {post.title}
                  </Link>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">/blog/{post.slug}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <PostStatusPill status={post.status} />
                  <span className="text-xs text-muted-foreground">{updatedFormatter.format(new Date(post.updated_at))}</span>
                  <Link
                    href={`/yonetim/yazilar/${post.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Düzenle
                  </Link>
                  {post.status === "published" && (
                    <a
                      href={`/blog/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Sitede gör
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span className="sr-only">(yeni sekmede açılır)</span>
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede yazı yok.</p>
        )}
      </div>
    </div>
  );
}
