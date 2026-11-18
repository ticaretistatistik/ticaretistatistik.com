import { cache } from "react";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";
import { parseLinks, parseResults, parseSurvey, type Project, type ProjectMember, type ProjectStatus } from "@/lib/project-meta";

export * from "@/lib/project-meta";

export const PROJECT_SELECT =
  "id, slug, title, summary, content, findings, type, status, start_date, end_date, cover_url, tags, links, survey, results, project_members(role, position, authors(key, name, title, url, image_url))";

type MemberRow = {
  role: string | null;
  position: number;
  authors: { key: string; name: string; title: string | null; url: string | null; image_url: string | null } | null;
};

export function projectPermalink(slug: string) {
  return `/projeler/${slug}`;
}

/** Veritabanı satırını sitede kullanılan biçime çevirir. */
export function toProject(row: {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  findings: string;
  type: Project["type"];
  status: ProjectStatus;
  start_date: string;
  end_date: string | null;
  cover_url: string | null;
  tags: string[];
  links: unknown;
  survey: unknown;
  results: unknown;
  project_members?: MemberRow[] | null;
}): Project {
  const members: ProjectMember[] = [...(row.project_members ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap((member) =>
      member.authors
        ? [
            {
              key: member.authors.key,
              name: member.authors.name,
              title: member.authors.title,
              url: member.authors.url,
              imageUrl: member.authors.image_url,
              role: member.role,
            },
          ]
        : [],
    );

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    content: row.content,
    findings: row.findings,
    type: row.type,
    status: row.status,
    date: row.start_date,
    endDate: row.end_date,
    coverUrl: row.cover_url,
    tags: row.tags,
    links: parseLinks(row.links),
    survey: parseSurvey(row.survey),
    results: parseResults(row.results),
    members,
    permalink: projectPermalink(row.slug),
  };
}

const STATUS_ORDER: ProjectStatus[] = ["acik", "devam-ediyor", "yayinda", "bakimda", "planlaniyor", "sonuclandi", "kapali", "tamamlandi"];

/** Yayındaki projeler: açık anketler önce, sonra tarihe göre (yeniden eskiye). */
export const getProjects = cache(async (): Promise<Project[]> => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient().from("projects").select(PROJECT_SELECT).eq("publish_status", "published");
  if (error || !data) return [];

  return data
    .map((row) => toProject(row as Parameters<typeof toProject>[0]))
    .sort((a, b) => {
      const byStatus = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      if (byStatus !== 0 && (a.status === "acik" || b.status === "acik")) return byStatus;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
});

export const getProject = cache(async (slug: string) => (await getProjects()).find((project) => project.slug === slug) ?? null);
