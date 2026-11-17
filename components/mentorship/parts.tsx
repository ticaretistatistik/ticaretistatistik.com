import Link from "next/link";
import { ArrowRight, GraduationCap, Linkedin, MapPin, Video } from "lucide-react";
import { UserAvatar } from "@/components/admin/user-avatar";
import { MEETING_LABEL, TONE_CLASS, mentorHeadline, type MeetingPref, type PublicMentor } from "@/lib/mentorship";
import { cn } from "@/lib/utils";

export const shortDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" });

export function Pill({ tone, children, className }: { tone: keyof typeof TONE_CLASS; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", TONE_CLASS[tone], className)}>{children}</span>;
}

export function TopicChips({ topics, max, highlight }: { topics: string[]; max?: number; highlight?: string[] }) {
  const shown = max ? topics.slice(0, max) : topics;
  const rest = topics.length - shown.length;
  const marked = new Set(highlight ?? []);
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((topic) => (
        <li
          key={topic}
          className={cn(
            "rounded-full border px-2.5 py-0.5 text-xs",
            marked.has(topic) ? "border-brand-accent/40 bg-brand-accent/10 font-medium text-brand-accent" : "border-border bg-background text-muted-foreground",
          )}
        >
          {topic}
        </li>
      ))}
      {rest > 0 && <li className="px-1 py-0.5 text-xs text-muted-foreground">+{rest}</li>}
    </ul>
  );
}

export function MeetingInfo({ meeting }: { meeting: MeetingPref }) {
  const Icon = meeting === "yuz-yuze" ? MapPin : Video;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5" />
      {MEETING_LABEL[meeting]}
    </span>
  );
}

/** Herkese açık mentör kartı (/mentorluk). */
export function MentorCard({ mentor }: { mentor: PublicMentor }) {
  const available = mentor.accepting && mentor.open_slots > 0;
  const headline = mentorHeadline(mentor);
  return (
    <article className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 transition-colors hover:border-foreground/15">
      <div className="flex items-start gap-4">
        <UserAvatar name={mentor.full_name} src={mentor.photo_url} size="lg" className="!h-14 !w-14 text-base" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold text-foreground">{mentor.full_name}</h3>
          {headline && <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{headline}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {mentor.is_alumni && (
              <Pill tone="new">
                <GraduationCap className="mr-1 h-3.5 w-3.5" />
                Mezun{mentor.grad_year ? ` · ${mentor.grad_year}` : ""}
              </Pill>
            )}
            {mentor.sector && <Pill tone="muted">{mentor.sector}</Pill>}
          </div>
        </div>
      </div>

      {mentor.bio && <p className="mt-5 line-clamp-4 text-sm leading-relaxed text-muted-foreground">{mentor.bio}</p>}
      <div className="mt-4">
        <TopicChips topics={mentor.topics} max={5} />
      </div>

      <div className="mt-auto pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <MeetingInfo meeting={mentor.meeting} />
          <span className={cn("inline-flex items-center gap-1.5 font-medium", available ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>
            <span className={cn("h-2 w-2 rounded-full", available ? "bg-emerald-500" : "bg-muted-foreground/50")} />
            {available ? `${mentor.open_slots} yer açık` : "Şu an kontenjan dolu"}
          </span>
        </div>
        <div className="mt-4 flex items-center gap-2">
          {available ? (
            <Link
              href={`/mentorluk/basvuru?mentor=${mentor.profile_id}`}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-brand-accent px-4 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              Bu mentörü tercih et
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-border text-sm text-muted-foreground">Yeni öğrenci almıyor</span>
          )}
          {mentor.linkedin_url && (
            <a
              href={mentor.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${mentor.full_name} LinkedIn profili (yeni sekmede açılır)`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              <Linkedin className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
