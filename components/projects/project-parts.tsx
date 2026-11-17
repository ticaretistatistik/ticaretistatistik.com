import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardList, FlaskConical, ListChecks, Timer, Users } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { STATUS_META, TONE_CLASS, TYPE_LABEL, daysLeft, isExternal, shortDateFormatter, type Project, type ProjectMember } from "@/lib/project-meta";
import { cn } from "@/lib/utils";

export function StatusPill({ status, className }: { status: Project["status"]; className?: string }) {
  const meta = STATUS_META[status];
  const tone = TONE_CLASS[meta.tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", tone.pill, className)}>
      <span className="relative flex h-2 w-2">
        {status === "acik" && (
          <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:animate-none", tone.dot)} />
        )}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", tone.dot)} />
      </span>
      {meta.label}
    </span>
  );
}

export function TypePill({ type, className }: { type: Project["type"]; className?: string }) {
  const Icon = type === "anket" ? ClipboardList : FlaskConical;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur", className)}>
      <Icon className="h-3.5 w-3.5" />
      {TYPE_LABEL[type]}
    </span>
  );
}

/** Kapak görseli olmayan projeler için marka işaretinden üretilen kapak. */
export function GeneratedCover({ project, className }: { project: Project; className?: string }) {
  const Icon = project.type === "anket" ? ClipboardList : FlaskConical;
  return (
    <div className={cn("relative isolate flex h-full w-full items-end overflow-hidden bg-brand-navy p-5", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-dots text-white/[0.10]" />
      <BrandMark className="absolute -right-10 -top-10 -z-10 w-56 opacity-[0.18]" disc="#94A6F0" line="#1F274B" />
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
        <Icon className="h-5 w-5" />
      </span>
    </div>
  );
}

export function SurveyFacts({ project, className }: { project: Project; className?: string }) {
  const survey = project.survey;
  const remaining = project.status === "acik" ? daysLeft(project.endDate) : null;
  const facts = [
    survey?.duration && { icon: Timer, text: `≈ ${survey.duration} dk` },
    survey?.questions && { icon: ListChecks, text: `${survey.questions} soru` },
    survey?.participants && { icon: Users, text: `${survey.participants} yanıt` },
    project.status === "acik" && project.endDate && {
      icon: CalendarClock,
      text: remaining === 0 ? "Bugün son gün" : remaining ? `Son ${remaining} gün` : `Son gün ${shortDateFormatter.format(new Date(project.endDate))}`,
    },
  ].filter(Boolean) as { icon: typeof Timer; text: string }[];

  if (!facts.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-sm", className)}>
      {facts.map(({ icon: Icon, text }) => (
        <li key={text} className="inline-flex items-center gap-1.5">
          <Icon className="h-4 w-4 opacity-70" />
          {text}
        </li>
      ))}
    </ul>
  );
}

export function AuthorStack({ members, size = 28 }: { members: ProjectMember[]; size?: number }) {
  if (!members.length) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex shrink-0 -space-x-2">
        {members.slice(0, 4).map((member) => (
          <img
            key={member.key}
            src={member.imageUrl || "/img/icon-192.png"}
            alt=""
            width={size}
            height={size}
            loading="lazy"
            style={{ width: size, height: size }}
            className="rounded-full border-2 border-card bg-muted object-cover"
          />
        ))}
      </div>
      <span className="truncate text-sm text-muted-foreground">
        {members[0].name}
        {members.length > 1 && ` +${members.length - 1}`}
      </span>
    </div>
  );
}

/** Proje sayfasındaki ekip listesi: fotoğraf, ad, projedeki görev. */
export function ProjectTeam({ members }: { members: ProjectMember[] }) {
  if (!members.length) return null;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {members.map((member) => {
        const body = (
          <>
            <img
              src={member.imageUrl || "/img/icon-192.png"}
              alt=""
              width={48}
              height={48}
              loading="lazy"
              className="h-12 w-12 shrink-0 rounded-full border border-border bg-muted object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-foreground">{member.name}</span>
              <span className="block truncate text-sm text-muted-foreground">{member.role || member.title || "Ekip üyesi"}</span>
            </span>
            {member.url && <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />}
          </>
        );
        const className = "group flex items-center gap-4 rounded-2xl border border-border bg-card p-4";
        return (
          <li key={member.key}>
            {member.url ? (
              <a
                href={member.url}
                target={isExternal(member.url) ? "_blank" : undefined}
                rel={isExternal(member.url) ? "noopener noreferrer" : undefined}
                className={cn(className, "transition-colors hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent")}
              >
                {body}
                {isExternal(member.url) && <span className="sr-only">(yeni sekmede açılır)</span>}
              </a>
            ) : (
              <div className={className}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <SpotlightCard className="h-full">
      <Link href={project.permalink} className="flex h-full flex-col focus-visible:outline-none">
        <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-muted">
          {project.coverUrl ? (
            <img
              src={project.coverUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover/spot:scale-[1.03] motion-reduce:transition-none"
            />
          ) : (
            <GeneratedCover project={project} />
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <TypePill type={project.type} />
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5 md:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={project.status} />
          </div>
          <h3 className="mt-4 text-lg font-semibold leading-snug text-foreground">{project.title}</h3>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{project.summary}</p>

          {project.type === "anket" && <SurveyFacts project={project} className="mt-4 text-muted-foreground" />}

          <div className="mt-auto flex items-center justify-between gap-4 pt-6">
            {project.members.length > 0 ? (
              <AuthorStack members={project.members} />
            ) : (
              <time dateTime={project.date} className="text-sm text-muted-foreground">
                {shortDateFormatter.format(new Date(project.date))}
              </time>
            )}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border transition-colors group-hover/spot:border-brand-accent group-hover/spot:bg-brand-accent group-hover/spot:text-brand-accent-foreground">
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover/spot:rotate-45 motion-reduce:transition-none" />
            </span>
          </div>
        </div>
      </Link>
    </SpotlightCard>
  );
}

/** Anket sonuçları: her soru için yatay çubuk grafik. Değerler metin olarak da okunur. */
export function SurveyResults({ project }: { project: Project }) {
  if (!project.results.length) return null;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
      {project.results.map((result) => {
        const max = Math.max(...result.items.map((item) => item.value), 1);
        const total = result.items.reduce((sum, item) => sum + item.value, 0);
        return (
          <figure key={result.question} className="rounded-2xl border border-border bg-card p-6">
            <figcaption>
              <p className="font-semibold leading-snug text-foreground">{result.question}</p>
              {result.note && <p className="mt-1 text-sm text-muted-foreground">{result.note}</p>}
            </figcaption>
            <ul className="mt-5 space-y-3">
              {result.items.map((item) => {
                const isTop = item.value === max;
                const valueText = result.unit === "%" ? `%${item.value}` : `${item.value} kişi`;
                return (
                  <li key={item.label}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className={cn("text-foreground", isTop && "font-semibold")}>{item.label}</span>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">{valueText}</span>
                    </div>
                    <div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full rounded-full", isTop ? "bg-brand-accent" : "bg-brand-tint/70 dark:bg-brand-tint/40")}
                        style={{ width: `${(item.value / max) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            {result.unit === "%" && total !== 100 && (
              <p className="mt-4 text-xs text-muted-foreground">Yuvarlama nedeniyle toplam %{total}.</p>
            )}
          </figure>
        );
      })}
    </div>
  );
}
