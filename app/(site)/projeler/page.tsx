import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Lightbulb, Mail } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { ProjectsBrowser } from "@/components/projects/projects-browser";
import { DraftPill, ProjectCard, StatusPill, SurveyFacts } from "@/components/projects/project-parts";
import { Eyebrow } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { getAuthors } from "@/lib/authors";
import { getProjects } from "@/lib/projects";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Projeler ve Anketler",
  description: "Veri ve Gelişim Birimi'nin geliştirdiği açık kaynak projeler ve topluluk anketleri.",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function ProjectsPage() {
  const projects = getProjects();
  const allAuthors = getAuthors();
  const authorsOf = (ids: string[]) => ids.map((id) => allAuthors[id]).filter(Boolean);

  const openSurveys = projects.filter((project) => project.type === "anket" && project.status === "acik");
  const stats = [
    { value: projects.filter((project) => project.type === "proje").length, label: "Proje" },
    { value: projects.filter((project) => project.type === "anket").length, label: "Anket" },
    { value: openSurveys.length, label: "Açık anket" },
  ];

  return (
    <div className="flex flex-col bg-background">
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-20rem] -z-10 h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-tint/30 blur-[140px] dark:bg-brand-tint/[0.08]"
        />
        <div className="container-custom grid grid-cols-1 items-end gap-10 pb-14 pt-12 md:pb-20 md:pt-20 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Eyebrow className="animate-fade-up">Veri ve Gelişim Birimi</Eyebrow>
            <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
              Projeler ve anketler.
            </h1>
            <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
              Birimimizin geliştirdiği açık kaynak araçlar ve topluluk anketleri. Açık anketlere buradan katılabilir, sonuçlanan
              anketlerin bulgularını inceleyebilirsin.
            </p>
          </div>
          <dl className="grid animate-fade-up grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border [animation-delay:240ms] lg:col-span-4">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-1 bg-background/90 p-4 backdrop-blur md:p-5">
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="font-serif text-3xl leading-none text-foreground">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* AÇIK ANKETLER */}
      {openSurveys.length > 0 && (
        <section className="border-t border-border">
          <div className="container-custom space-y-4 py-12 md:py-16">
            {openSurveys.map((survey) => (
              <Reveal key={survey.slug}>
                <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-navy p-7 text-white ring-1 ring-transparent dark:ring-white/10 md:p-10">
                  <div aria-hidden="true" className="absolute inset-0 -z-10 bg-dots text-white/[0.10] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
                  <BrandMark className="absolute -bottom-24 -right-20 -z-10 w-80 opacity-[0.14]" disc="#94A6F0" line="#1F274B" />
                  <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-8">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={survey.status} className="border-white/15 bg-white/10 text-white" />
                        {survey.draft && <DraftPill />}
                      </div>
                      <h2 className="mt-5 font-serif text-3xl font-normal leading-tight text-white md:text-4xl">{survey.title}</h2>
                      <p className="mt-3 max-w-2xl leading-relaxed text-white/75">{survey.summary}</p>
                      <SurveyFacts project={survey} className="mt-5 text-white/80" />
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-stretch">
                      {survey.survey?.formUrl && (
                        <a
                          href={survey.survey.formUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                        >
                          Ankete katıl
                          <ArrowUpRight className="h-4 w-4" />
                          <span className="sr-only">(yeni sekmede açılır)</span>
                        </a>
                      )}
                      <Link
                        href={survey.permalink}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                      >
                        Anket hakkında
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* LİSTE */}
      <section className="border-t border-border">
        <div className="container-custom py-14 md:py-20">
          <ProjectsBrowser
            items={projects.map((project) => ({
              key: project.slug,
              type: project.type,
              card: <ProjectCard project={project} authors={authorsOf(project.authors)} />,
            }))}
          />
        </div>
      </section>

      {/* ÖNERİ */}
      <section className="border-t border-border bg-card/40">
        <div className="container-custom py-14 md:py-20">
          <div className="flex flex-col items-start gap-6 rounded-2xl border border-border bg-card p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                <Lightbulb className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Bir proje ya da anket fikrin mi var?</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  Veri ve Gelişim Birimi&apos;ne yaz; fikrini birlikte değerlendirelim.
                </p>
              </div>
            </div>
            <a
              href="mailto:ticaretstat@gmail.com?subject=Proje%20%2F%20anket%20%C3%B6nerisi"
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light",
                focusRing,
              )}
            >
              <Mail className="h-4 w-4" />
              Öneri gönder
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
