import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import { Markdown } from "@/components/markdown/markdown";
import { PROSE_CLASS } from "@/components/markdown/markdown-components";
import { AuthorStack, GeneratedCover, ProjectTeam, StatusPill, SurveyFacts, SurveyResults, TypePill } from "@/components/projects/project-parts";
import { ProjectShare } from "@/components/projects/project-share";
import { STATUS_META, TYPE_LABEL, dateFormatter, getProject, getProjects, isExternal, shortDateFormatter, type Project } from "@/lib/projects";
import type { ShareProject } from "@/lib/share-image";
import { absoluteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return (await getProjects()).map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const project = await getProject(params.slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
    openGraph: { title: project.title, description: project.summary, images: project.coverUrl ? [project.coverUrl] : undefined },
  };
}

/** Instagram görseli için projenin özeti (görsel tarayıcıda çizilir). */
function shareData(project: Project): ShareProject {
  const survey = project.survey;
  const facts: string[] = [];
  if (project.type === "anket") {
    if (survey?.duration) facts.push(`≈ ${survey.duration} dk`);
    if (survey?.questions) facts.push(`${survey.questions} soru`);
    if (survey?.participants) facts.push(`${survey.participants} yanıt`);
    // Paylaşılan görsel günlerce görülür: "son 3 gün" yerine kesin tarih
    if (project.status === "acik" && project.endDate) facts.push(`Son gün ${shortDateFormatter.format(new Date(project.endDate))}`);
  }
  return {
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    typeLabel: TYPE_LABEL[project.type],
    statusLabel: STATUS_META[project.status].label,
    tone: STATUS_META[project.status].tone,
    isSurvey: project.type === "anket",
    url: absoluteUrl(project.permalink),
    displayUrl: `ticaretistatistik.com${project.permalink}`,
    coverUrl: project.coverUrl,
    facts,
    members: project.members.map((member) => ({ name: member.name, imageUrl: member.imageUrl })),
    tags: project.tags,
  };
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default async function ProjectPage(props: Props) {
  const params = await props.params;
  const project = await getProject(params.slug);
  if (!project) notFound();
  const isSurvey = project.type === "anket";
  const formUrl = project.survey?.formUrl;

  return (
    <article className="flex flex-col bg-background">
      {/* BAŞLIK */}
      <header className="relative isolate overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-16 lg:px-8">
          <Link
            href="/projeler"
            className={cn("group inline-flex items-center gap-2 rounded-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", focusRing)}
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
            Projeler ve anketler
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <TypePill type={project.type} />
            <StatusPill status={project.status} />
          </div>
          <h1 className="mt-5 font-serif text-[clamp(2.25rem,5vw,3.75rem)] font-normal leading-[1.05] tracking-[-0.02em] text-foreground">
            {project.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{project.summary}</p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              {isSurvey ? "Yayın" : "Başlangıç"}: {dateFormatter.format(new Date(project.date))}
            </span>
            {isSurvey && project.endDate && (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                Son gün: {dateFormatter.format(new Date(project.endDate))}
              </span>
            )}
            <AuthorStack members={project.members} size={30} />
          </div>

          {project.tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  #{tag}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {project.links.map((link, index) => {
              const external = isExternal(link.url);
              const className = cn(
                "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors",
                index === 0
                  ? "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light"
                  : "border border-border bg-card text-foreground hover:border-foreground/20 hover:bg-muted",
                focusRing,
              );
              const Icon = external ? ArrowUpRight : ArrowRight;
              return external ? (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className={className}>
                  {link.label}
                  <Icon className="h-4 w-4" />
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              ) : (
                <Link key={link.url} href={link.url} className={className}>
                  {link.label}
                  <Icon className="h-4 w-4" />
                </Link>
              );
            })}
            <ProjectShare project={shareData(project)} />
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        {/* ANKET KUTUSU */}
        {isSurvey && (
          <section aria-label="Anket bilgileri" className="mb-12 rounded-2xl border border-border bg-card p-6 md:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-lg font-semibold text-foreground">
                  {project.status === "acik"
                    ? "Bu anket yanıtlara açık."
                    : project.status === "kapali"
                      ? "Yanıt toplama süresi sona erdi; sonuçlar hazırlanıyor."
                      : "Anket tamamlandı, sonuçlar aşağıda."}
                </p>
                <SurveyFacts project={project} className="mt-3 text-muted-foreground" />
              </div>
              {project.status === "acik" && formUrl && (
                <a
                  href={formUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light",
                    focusRing,
                  )}
                >
                  Ankete katıl
                  <ArrowUpRight className="h-4 w-4" />
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* BULGULAR: anketin öne çıkan sonuçları, grafiklerden önce */}
        {isSurvey && project.findings.trim() && (
          <section aria-labelledby="bulgular" className="mb-14">
            <h2 id="bulgular" className="mb-6 font-serif text-3xl font-normal text-foreground">
              Bulgular
            </h2>
            <div className="rounded-2xl border border-brand-accent/30 bg-brand-light/40 p-6 dark:bg-brand-accent/[0.07] md:p-8">
              <div className={cn(PROSE_CLASS, "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0")}>
                <Markdown content={project.findings} />
              </div>
            </div>
          </section>
        )}

        {/* SONUÇLAR */}
        {project.results.length > 0 && (
          <section aria-labelledby="sonuclar" className="mb-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h2 id="sonuclar" className="font-serif text-3xl font-normal text-foreground">Sonuçlar</h2>
              {project.survey?.participants && (
                <p className="font-mono text-xs text-muted-foreground">n = {project.survey.participants}</p>
              )}
            </div>
            <SurveyResults project={project} />
          </section>
        )}

        {/* KAPAK */}
        {project.coverUrl ? (
          <div className="mb-12 overflow-hidden rounded-2xl border border-border bg-muted">
            <img src={project.coverUrl} alt={`${project.title} kapak görseli`} className="max-h-[32rem] w-full object-cover object-top" />
          </div>
        ) : (
          !isSurvey && <GeneratedCover project={project} className="mb-12 aspect-[21/9] rounded-2xl" />
        )}

        {/* İÇERİK: projenin açıklaması ya da anketin amacı ve yöntemi */}
        {project.content.trim() &&
          (isSurvey ? (
            <section aria-labelledby="anket-hakkinda">
              <h2 id="anket-hakkinda" className="mb-6 font-serif text-3xl font-normal text-foreground">
                Anket hakkında
              </h2>
              <div className={PROSE_CLASS}>
                <Markdown content={project.content} />
              </div>
            </section>
          ) : (
            <div className={PROSE_CLASS}>
              <Markdown content={project.content} />
            </div>
          ))}

        {/* EKİP */}
        {project.members.length > 0 && (
          <section aria-labelledby="ekip" className="mt-14 border-t border-border pt-10">
            <h2 id="ekip" className="font-serif text-3xl font-normal text-foreground">
              Proje ekibi
            </h2>
            <div className="mt-6">
              <ProjectTeam members={project.members} />
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
