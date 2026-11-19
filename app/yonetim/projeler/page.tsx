import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ClipboardList, FlaskConical, FolderPlus, PenLine } from "lucide-react";
import { POST_STATUS_META, PostStatusPill } from "@/components/admin/post-status";
import { UserAvatar } from "@/components/admin/user-avatar";
import { StatusPill } from "@/components/projects/project-parts";
import { requireRole } from "@/lib/auth";
import { readMembers } from "@/lib/admin-data";
import { TYPE_LABEL } from "@/lib/project-meta";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Projeler" };

type PublishStatus = Database["public"]["Enums"]["post_status"];
const FILTERS: (PublishStatus | "tumu")[] = ["tumu", "draft", "review", "published", "archived"];

const updatedFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" });

export default async function ProjectsAdminPage(props: { searchParams: Promise<{ durum?: string; silindi?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireRole();
  if (!session) return null;

  const { data } = await (await createClient())
    .from("projects")
    .select("id, slug, title, type, status, publish_status, updated_at, created_by, project_members(person_key, role, position, authors(name, image_url, profile_id))")
    .order("updated_at", { ascending: false });

  // Yayındaki projeler herkese açık; yazar panelde yalnızca kendi açtığı ya da ekibinde olduğu projeleri görür
  const all = (data ?? []).filter(
    (project) => session.role !== "author" || project.created_by === session.user.id || readMembers(project.project_members, session.user.id).isMember,
  );
  const filter = FILTERS.includes(searchParams.durum as PublishStatus) ? (searchParams.durum as PublishStatus) : "tumu";
  const visible = filter === "tumu" ? all : all.filter((project) => project.publish_status === filter);
  const count = (status: PublishStatus | "tumu") => (status === "tumu" ? all.length : all.filter((project) => project.publish_status === status).length);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Projeler ve anketler</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {session.role === "author"
              ? "Açtığın ve ekibinde olduğun projeler. Yayın için bir editörün onayı gerekir."
              : "Veri ve Gelişim Birimi projeleri; yayınladığın değişiklikler /projeler sayfasında hemen görünür."}
          </p>
        </div>
        <Link
          href="/yonetim/projeler/yeni"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <FolderPlus className="h-4 w-4" />
          Yeni proje
        </Link>
      </div>

      {searchParams.silindi && (
        <p role="status" className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          Proje silindi.
        </p>
      )}

      <nav aria-label="Yayın durumuna göre filtrele" className="mt-8 flex flex-wrap gap-2">
        {FILTERS.map((status) => (
          <Link
            key={status}
            href={status === "tumu" ? "/yonetim/projeler" : `/yonetim/projeler?durum=${status}`}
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
            {visible.map((project) => {
              const Icon = project.type === "anket" ? ClipboardList : FlaskConical;
              const team = [...project.project_members].sort((a, b) => a.position - b.position);
              return (
                <li key={project.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4 md:px-6">
                  <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground md:flex" title={TYPE_LABEL[project.type]}>
                    <Icon className="h-5 w-5" />
                    <span className="sr-only">{TYPE_LABEL[project.type]}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/yonetim/projeler/${project.id}`}
                      className="line-clamp-1 font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    >
                      {project.title}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <StatusPill status={project.status} className="py-0.5" />
                      {team.length > 0 ? (
                        <span className="flex items-center gap-2">
                          <span className="flex -space-x-2">
                            {team.slice(0, 5).map((member) => (
                              <UserAvatar
                                key={member.person_key}
                                name={member.authors?.name ?? member.person_key}
                                src={member.authors?.image_url}
                                className="!h-6 !w-6 border-2 border-card text-[9px]"
                              />
                            ))}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {team.length} kişi
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Ekip atanmadı</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <PostStatusPill status={project.publish_status} />
                    <span className="text-xs text-muted-foreground">{updatedFormatter.format(new Date(project.updated_at))}</span>
                    <Link
                      href={`/yonetim/projeler/${project.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      Düzenle
                    </Link>
                    {project.publish_status === "published" && (
                      <a
                        href={`/projeler/${project.slug}`}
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
              );
            })}
          </ul>
        ) : (
          <p className="px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede proje yok.</p>
        )}
      </div>
    </div>
  );
}
