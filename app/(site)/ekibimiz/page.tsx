import type { Metadata } from "next";
import type { ComponentType } from "react";
import { ArrowUpRight, Github, Globe, Instagram, Linkedin, Mail } from "lucide-react";
import { TEAM_PERIOD, groupTeam, teamMembers, type TeamMember } from "@/lib/team";
import { TeamMarquee, initials } from "@/components/team/team-marquee";
import { Eyebrow, SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ekibimiz",
  description: `İstatistik Topluluğu ${TEAM_PERIOD} yönetim kurulu: başkanlık ve birimler.`,
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type Icon = ComponentType<{ className?: string }>;

function MediumIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z" />
    </svg>
  );
}

function slugify(text: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return text
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (char) => map[char])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function socialLinks(member: TeamMember): { label: string; href: string; icon: Icon }[] {
  return [
    member.linkedin && { label: "LinkedIn", href: member.linkedin, icon: Linkedin },
    member.github && { label: "GitHub", href: member.github, icon: Github },
    member.medium && { label: "Medium", href: member.medium, icon: MediumIcon },
    member.website && { label: "Kişisel web sitesi", href: member.website, icon: Globe },
  ].filter(Boolean) as { label: string; href: string; icon: Icon }[];
}

function MemberCard({ member, unit }: { member: TeamMember; unit?: string }) {
  const links = socialLinks(member);
  // Birim adı başlıkta yazdığı için görevi kısalt: "Veri ve Gelişim Birimi Başkanı" → "Birim Başkanı"
  const role = unit && member.role.startsWith(unit) ? `Birim ${member.role.slice(unit.length).trim()}` : member.role;
  return (
    <SpotlightCard className="h-full">
      <article className="flex h-full flex-col">
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          {member.image ? (
            <img
              src={member.image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover object-[center_25%] transition-transform duration-700 ease-out group-hover/spot:scale-[1.04] motion-reduce:transition-none"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-mid to-brand-navy font-serif text-7xl text-white/90">
              {initials(member.name)}
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col p-5 md:p-6">
          <h3 className="text-lg font-semibold leading-snug text-foreground">{member.name}</h3>
          <p className="mt-1 text-sm font-medium text-brand-accent">{role}</p>
          {member.bio && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{member.bio}</p>}
          {links.length > 0 && (
            <ul className="mt-auto flex gap-2 pt-5">
              {links.map(({ label, href, icon: LinkIcon }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-brand-accent hover:bg-brand-accent hover:text-brand-accent-foreground",
                      focusRing,
                    )}
                  >
                    <LinkIcon className="h-4 w-4" />
                    <span className="sr-only">
                      {member.name} — {label} (yeni sekmede açılır)
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </article>
    </SpotlightCard>
  );
}

export default function TeamPage() {
  const groups = groupTeam();
  const leadership = groups.find((group) => group.name === "Başkanlık");
  const units = groups.filter((group) => group.name !== "Başkanlık");
  const unitMemberCount = units.reduce((total, group) => total + group.members.length, 0);
  const unitCount = units.length;

  const stats = [
    { value: String(teamMembers.length), label: "Üye" },
    { value: String(unitCount), label: "Birim" },
    { value: TEAM_PERIOD, label: "Dönem" },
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

        <div className="container-custom grid grid-cols-1 items-center gap-12 pb-16 pt-12 md:pb-24 md:pt-20 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow className="animate-fade-up">Yönetim kurulu · {TEAM_PERIOD}</Eyebrow>
            <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,5.5vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
              Topluluğu yürüten ekip.
            </h1>
            <p className="mt-6 max-w-lg animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
              Etkinlikleri, eğitim içeriklerini, tasarımı ve sponsorlukları planlayan yönetim kurulumuzla tanışın.
            </p>

            <dl className="mt-10 grid max-w-md animate-fade-up grid-cols-[1fr_1fr_1.5fr] gap-px overflow-hidden rounded-2xl border border-border bg-border [animation-delay:240ms]">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse gap-1 bg-background/90 p-4 backdrop-blur">
                  <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                  <dd className={cn("font-serif leading-none text-foreground", stat.value.length > 3 ? "whitespace-nowrap text-xl md:text-2xl" : "text-2xl md:text-3xl")}>
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            <nav aria-label="Birimler" className="mt-8 animate-fade-up [animation-delay:320ms]">
              <ul className="flex flex-wrap gap-2">
                {groups.map((group) => (
                  <li key={group.name}>
                    <a
                      href={`#${slugify(group.name)}`}
                      className={cn(
                        "inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground",
                        focusRing,
                      )}
                    >
                      {group.name}
                      <span className="font-mono text-[11px] opacity-60">{group.members.length}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="animate-fade-up [animation-delay:200ms] lg:col-span-7">
            <div className="relative isolate h-[22rem] overflow-hidden rounded-3xl bg-brand-navy shadow-2xl shadow-brand-navy/25 ring-1 ring-transparent dark:shadow-black/60 dark:ring-white/10 md:h-[28rem]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-dots text-white/[0.10] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
              />
              <TeamMarquee members={teamMembers} duration="60s" className="absolute inset-0" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-brand-navy to-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-brand-navy to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* BAŞKANLIK */}
      <section id="baskanlik" className="scroll-mt-24 border-t border-border">
        <div className="container-custom py-16 md:py-24">
          <SectionHeading eyebrow={`01 · ${leadership?.members.length ?? 0} kişi`} title="Başkanlık" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {leadership?.members.map((member, index) => (
              <Reveal key={member.name} delay={index * 80} className="h-full">
                <MemberCard member={member} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* BİRİMLER */}
      {units.length > 0 && (
        <section id="birimler" className="scroll-mt-24 border-t border-border bg-card/40">
          <div className="container-custom py-16 md:py-24">
            <SectionHeading
              eyebrow={`02 · ${units.length} birim · ${unitMemberCount} kişi`}
              title="Birimler"
              description="Eğitim içerikleri, tasarım ve sosyal medya, sponsorluk ve organizasyon çalışmalarını yürüten birim yöneticileri."
            />
            <div className="flex flex-col divide-y divide-border">
              {units.map((group) => (
                <div
                  key={group.name}
                  id={slugify(group.name)}
                  className="grid scroll-mt-28 grid-cols-1 gap-6 py-10 first:pt-0 last:pb-0 lg:grid-cols-12 lg:gap-10"
                >
                  <div className="lg:col-span-3">
                    <div className="lg:sticky lg:top-28">
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                        {group.members.length} kişi
                      </p>
                      <h3 className="mt-2 font-serif text-2xl font-normal leading-tight text-foreground md:text-3xl">{group.name}</h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-9 lg:gap-5 xl:grid-cols-3">
                    {group.members.map((member, index) => (
                      <Reveal key={member.name} delay={index * 80} className="h-full">
                        <MemberCard member={member} unit={group.name} />
                      </Reveal>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* İLETİŞİM */}
      <section className="border-t border-border">
        <div className="container-custom py-16 md:py-24">
          <Reveal>
            <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-navy px-6 py-12 text-white ring-1 ring-transparent dark:ring-white/10 sm:px-10 md:px-14 md:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-dots text-white/[0.12] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]"
              />
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h2 className="font-serif text-3xl font-normal leading-tight text-white md:text-5xl">Ekiple iletişime geç.</h2>
                  <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/75">
                    Topluluk çalışmalarında yer almak, iş birliği önermek ya da bir etkinlik fikrini paylaşmak için bize yaz.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
                  <a
                    href="mailto:ticaretstat@gmail.com"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                  >
                    <Mail className="h-4 w-4" />
                    ticaretstat@gmail.com
                  </a>
                  <a
                    href="https://instagram.com/istatistikticaret"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                  >
                    <Instagram className="h-4 w-4" />
                    Instagram
                    <ArrowUpRight className="h-4 w-4 opacity-70" />
                    <span className="sr-only">(yeni sekmede açılır)</span>
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
