import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  CalendarDays,
  GraduationCap,
  Handshake,
  MapPin,
  MessageCircle,
  Mic,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { AlumniDirectory } from "@/components/network/alumni-directory";
import { NetworkGraph } from "@/components/network/network-graph";
import { Eyebrow, SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { NETWORK_LINKS, OPPORTUNITY_LABEL, countBy, getAlumni, getOpportunities, type Opportunity } from "@/lib/network";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Mezun ve Sektör Ağı",
  description: "Mezunlarımızı, öğrencilerimizi ve sektör profesyonellerini buluşturan ağ: mentorluk, staj ve kariyer fırsatları.",
};

type Icon = ComponentType<{ className?: string }>;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const deadlineFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" });

const entryPoints: { icon: Icon; who: string; title: string; text: string; href: string; cta: string }[] = [
  { icon: GraduationCap, who: "Öğrenciysen", title: "Mentor bul, fırsatları yakala", text: "Sektördeki mezunlarımızdan rehberlik al; staj ve iş ilanlarını takip et.", href: "/mentorluk", cta: "Mentörlük programı" },
  { icon: Users, who: "Mezunsan", title: "Ağa katıl, deneyimini paylaş", text: "Rehbere eklen, mentor ol, kariyer hikâyeni öğrencilerle paylaş.", href: "#katil", cta: "Ağa katıl" },
  { icon: Building2, who: "Kurumsan", title: "Yetenekle tanış", text: "Staj ilanı ver, etkinliklerimizde konuşmacı ol, birlikte proje geliştirelim.", href: "#is-birligi", cta: "İş birliği" },
];

const mentorshipSteps = [
  { title: "Başvur", text: "İlgilendiğin alanı ve hedefini kısaca anlatan bir talep gönder." },
  { title: "Eşleş", text: "Birim, talebini alanına uygun ve mentorluğa açık bir mezunla eşleştirir." },
  { title: "Görüş", text: "Mentorunla belirlediğiniz sıklıkta çevrimiçi ya da yüz yüze görüşün." },
];

function OpportunityCard({ opportunity }: { opportunity: Opportunity }) {
  const days = opportunity.deadline
    ? Math.ceil((new Date(`${opportunity.deadline}T23:59:59`).getTime() - Date.now()) / 86_400_000)
    : null;
  return (
    <SpotlightCard className="h-full">
      <div className="flex h-full flex-col p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-brand-accent/30 bg-brand-accent/10 px-2.5 py-0.5 text-xs font-medium text-brand-accent">
            {OPPORTUNITY_LABEL[opportunity.type]}
          </span>
          {opportunity.sample && (
            <span className="rounded-full border border-dashed border-amber-500/60 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Örnek
            </span>
          )}
        </div>
        <h3 className="mt-4 text-lg font-semibold leading-snug text-foreground">{opportunity.title}</h3>
        <p className="mt-1 text-sm font-medium text-foreground/80">{opportunity.company}</p>
        <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            {opportunity.location}
          </p>
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0" />
            {opportunity.deadline
              ? `Son başvuru ${deadlineFormatter.format(new Date(opportunity.deadline))}${days !== null && days <= 14 ? ` · ${days} gün kaldı` : ""}`
              : "Sürekli açık"}
          </p>
        </div>
        <div className="mt-auto pt-6">
          {opportunity.sample ? (
            <span className="inline-flex h-10 items-center rounded-full border border-dashed border-border px-4 text-sm text-muted-foreground">
              Örnek ilan — bağlantı yok
            </span>
          ) : (
            <a
              href={opportunity.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("inline-flex h-10 items-center gap-2 rounded-full bg-brand-accent px-4 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light", focusRing)}
            >
              Başvur
              <ArrowUpRight className="h-4 w-4" />
              <span className="sr-only">— {opportunity.title} (yeni sekmede açılır)</span>
            </a>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}

export default function NetworkPage() {
  const alumni = getAlumni();
  const opportunities = getOpportunities();
  const hasSamples = alumni.some((alumnus) => alumnus.sample) || opportunities.some((opportunity) => opportunity.sample);

  const companyCount = new Set(alumni.map((alumnus) => alumnus.company)).size;
  const mentorCount = alumni.filter((alumnus) => alumnus.mentor).length;
  const stats = [
    { value: alumni.length, label: "Mezun" },
    { value: companyCount, label: "Kurum" },
    { value: mentorCount, label: "Mentor" },
  ];

  const sectorCounts = Array.from(countBy(alumni, (alumnus) => alumnus.sector)).sort((a, b) => b[1] - a[1]);
  const maxSector = Math.max(1, ...sectorCounts.map(([, count]) => count));
  const yearCounts = countBy(alumni, (alumnus) => alumnus.gradYear);
  const yearKeys = Array.from(yearCounts.keys());
  const firstYear = Math.min(...yearKeys);
  const years = yearKeys.length ? Array.from({ length: Math.max(...yearKeys) - firstYear + 1 }, (_, i) => firstYear + i) : [];
  const maxYear = Math.max(1, ...Array.from(yearCounts.values()));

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
        <div className="container-custom grid grid-cols-1 items-center gap-10 pb-12 pt-12 md:pt-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Eyebrow className="animate-fade-up">Mezun ve sektör ağı</Eyebrow>
            <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,5.5vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
              Sınıftan sektöre uzanan ağ.
            </h1>
            <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
              Mezunlarımızı, öğrencilerimizi ve sektör profesyonellerini bir araya getiriyoruz: mentorluk, staj ve kariyer
              fırsatları, sektör buluşmaları.
            </p>
            {hasSamples && (
              <p className="mt-6 inline-flex animate-fade-up items-center gap-2 rounded-xl border border-dashed border-amber-500/60 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
                <Sparkles className="h-4 w-4 shrink-0" />
                Tasarım önizlemesi: &ldquo;Örnek&rdquo; işaretli kayıtlar kurgusaldır, yalnızca geliştirmede görünür.
              </p>
            )}
          </div>
          <div className="animate-fade-up [animation-delay:200ms] lg:col-span-6">
            <NetworkGraph className="mx-auto h-auto w-full max-w-[34rem]" />
          </div>
        </div>

        {/* Üç giriş kapısı */}
        <div className="container-custom grid grid-cols-1 gap-4 pb-16 md:grid-cols-3 md:pb-24 lg:gap-5">
          {entryPoints.map(({ icon: EntryIcon, who, title, text, href, cta }, index) => (
            <Reveal key={who} delay={index * 80} className="h-full">
              <SpotlightCard className="h-full">
                <a href={href} className="flex h-full flex-col p-6 focus-visible:outline-none md:p-7">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                    <EntryIcon className="h-5 w-5" />
                  </span>
                  <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{who}</p>
                  <h2 className="mt-2 text-xl font-semibold text-foreground">{title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-brand-accent">
                    {cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover/spot:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                </a>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* MEZUNLAR NEREDE ÇALIŞIYOR */}
      {alumni.length > 0 && (
        <section className="border-t border-border bg-card/40">
          <div className="container-custom py-16 md:py-24">
            <Reveal>
              <SectionHeading
                eyebrow="Rakamlarla ağ"
                title="Mezunlarımız nerede çalışıyor?"
                description="Ağa katılan mezunların sektörlere ve mezuniyet yıllarına göre dağılımı. Yeni kayıtlarla kendiliğinden güncellenir."
              />
            </Reveal>

            <dl className="mb-5 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse gap-1 bg-card p-5 md:p-6">
                  <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                  <dd className="font-serif text-4xl leading-none text-foreground">{stat.value}</dd>
                </div>
              ))}
            </dl>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:gap-5">
              <figure className="rounded-2xl border border-border bg-card p-6 lg:col-span-3">
                <figcaption className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold text-foreground">Sektör dağılımı</span>
                  <span className="font-mono text-xs text-muted-foreground">n = {alumni.length}</span>
                </figcaption>
                <ul className="mt-5 space-y-3">
                  {sectorCounts.map(([sector, count], index) => (
                    <li key={sector}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className={cn("text-foreground", index === 0 && "font-semibold")}>{sector}</span>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          {count} · %{Math.round((count / alumni.length) * 100)}
                        </span>
                      </div>
                      <div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn("h-full rounded-full", index === 0 ? "bg-brand-accent" : "bg-brand-tint/70 dark:bg-brand-tint/40")}
                          style={{ width: `${(count / maxSector) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </figure>

              <figure className="flex flex-col rounded-2xl border border-border bg-card p-6 lg:col-span-2">
                <figcaption className="font-semibold text-foreground">Mezuniyet yılı</figcaption>
                <div className="mt-5 flex flex-1 items-end gap-2" role="list" aria-label="Mezuniyet yılına göre mezun sayısı">
                  {years.map((year) => {
                    const count = yearCounts.get(year) ?? 0;
                    return (
                      <div key={year} role="listitem" className="flex min-h-[10rem] flex-1 flex-col items-center justify-end gap-2">
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{count || ""}</span>
                        <div
                          aria-hidden="true"
                          className={cn("w-full rounded-t-md", count === maxYear ? "bg-brand-accent" : "bg-brand-tint/70 dark:bg-brand-tint/40")}
                          style={{ height: `${(count / maxYear) * 8}rem`, minHeight: count ? "0.25rem" : 0 }}
                        />
                        <span className="font-mono text-[10px] text-muted-foreground">
                          <span className="sr-only">{year}: {count} mezun</span>
                          <span aria-hidden="true">&apos;{String(year).slice(2)}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </figure>
            </div>
          </div>
        </section>
      )}

      {/* MEZUN REHBERİ */}
      <section id="rehber" className="scroll-mt-24 border-t border-border">
        <div className="container-custom py-16 md:py-24">
          <Reveal>
            <SectionHeading
              eyebrow="Mezun rehberi"
              title="Mezunlarımızla tanış."
              description="Rehberde yalnızca mezunlarımızın onay verdiği bilgiler yer alır. İletişim LinkedIn veya mentorluk talebi üzerinden kurulur."
            />
          </Reveal>
          {alumni.length > 0 ? (
            <AlumniDirectory alumni={alumni} mentorRequestUrl={NETWORK_LINKS.mentorRequest} />
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
              <UserPlus className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mx-auto mt-4 max-w-md text-muted-foreground">Rehber yeni açılıyor. İlk mezunlarımızdan biri sen ol.</p>
              <a
                href="#katil"
                className={cn("mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground", focusRing)}
              >
                Ağa katıl
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* MENTORLUK */}
      <section id="mentorluk" className="scroll-mt-24 border-t border-border bg-card/40">
        <div className="container-custom grid grid-cols-1 gap-10 py-16 md:py-24 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Reveal>
              <Eyebrow>Mentorluk programı</Eyebrow>
              <h2 className="mt-5 font-serif text-3xl font-normal leading-[1.1] text-foreground md:text-[2.75rem]">
                Yolu yürümüş birinden dinle.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                Kariyer planı, staj başvurusu, yüksek lisans ya da ilk iş görüşmesi… Mentorluğa açık mezunlarımız deneyimlerini
                paylaşıyor.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={NETWORK_LINKS.mentorRequest}
                  className={cn("inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light", focusRing)}
                >
                  <MessageCircle className="h-4 w-4" />
                  Mentor talep et
                </a>
                <a
                  href={NETWORK_LINKS.mentorApply}
                  className={cn("inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted", focusRing)}
                >
                  Mentor ol
                </a>
              </div>
            </Reveal>
          </div>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7 lg:gap-5">
            {mentorshipSteps.map((step, index) => (
              <li key={step.title}>
                <Reveal delay={index * 80} className="h-full">
                  <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-6">
                    <span className="font-serif text-4xl leading-none text-brand-accent">{String(index + 1).padStart(2, "0")}</span>
                    <h3 className="mt-6 font-semibold text-foreground">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FIRSATLAR */}
      <section id="firsatlar" className="scroll-mt-24 border-t border-border">
        <div className="container-custom py-16 md:py-24">
          <Reveal>
            <SectionHeading
              eyebrow="Fırsatlar"
              title="Staj ve iş ilanları"
              description="Mezunlarımızın ve iş birliği yaptığımız kurumların paylaştığı ilanlar. Süresi geçen ilanlar otomatik kaldırılır."
            />
          </Reveal>
          {opportunities.length > 0 ? (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {opportunities.map((opportunity, index) => (
                <li key={`${opportunity.company}-${opportunity.title}`}>
                  <Reveal delay={index * 80} className="h-full">
                    <OpportunityCard opportunity={opportunity} />
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
              <Briefcase className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mx-auto mt-4 max-w-md text-muted-foreground">Şu an açık ilan yok. Bir ilanın varsa bize ilet, burada paylaşalım.</p>
            </div>
          )}
          <p className="mt-6 text-sm text-muted-foreground">
            İlan paylaşmak ister misin?{" "}
            <a href={NETWORK_LINKS.postOpportunity} className={cn("font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>
              İlanını gönder
            </a>
          </p>
        </div>
      </section>

      {/* BULUŞMALAR + İŞ BİRLİĞİ + HİKÂYELER */}
      <section id="is-birligi" className="scroll-mt-24 border-t border-border bg-card/40">
        <div className="container-custom grid grid-cols-1 gap-4 py-16 md:grid-cols-3 md:py-24 lg:gap-5">
          {[
            { icon: Mic, title: "Sektör buluşmaları", text: "Mezunlarımızı ve sektör profesyonellerini panel, atölye ve teknik gezilerde ağırlıyoruz.", href: "/etkinlikler", cta: "Etkinlik takvimi", internal: true },
            { icon: Handshake, title: "Kurumlar için iş birliği", text: "Staj programı, konuşmacılık, vaka çalışması ya da sponsorluk için Sponsorluk ve Organizasyon Birimi'ne yazın.", href: NETWORK_LINKS.partner, cta: "İletişime geç", internal: false },
            { icon: Sparkles, title: "Kariyer hikâyeleri", text: "Mezun olduktan sonra neler yaşadın? Hikâyeni blogumuzda öğrencilerle paylaşalım.", href: NETWORK_LINKS.story, cta: "Hikâyeni anlat", internal: false },
          ].map(({ icon: CardIcon, title, text, href, cta, internal }, index) => {
            const body = (
              <>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                  <CardIcon className="h-5 w-5" />
                </span>
                <h2 className="mt-6 text-lg font-semibold text-foreground">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-brand-accent">
                  {cta}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </>
            );
            const className = "flex h-full flex-col p-6 focus-visible:outline-none md:p-7";
            return (
              <Reveal key={title} delay={index * 80} className="h-full">
                <SpotlightCard className="h-full">
                  {internal ? (
                    <Link href={href} className={className}>{body}</Link>
                  ) : (
                    <a href={href} className={className}>{body}</a>
                  )}
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* KATIL */}
      <section id="katil" className="scroll-mt-24 border-t border-border">
        <div className="container-custom py-16 md:py-24">
          <Reveal>
            <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-navy px-6 py-12 text-white ring-1 ring-transparent dark:ring-white/10 sm:px-10 md:px-14 md:py-16">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-dots text-white/[0.12] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h2 className="font-serif text-3xl font-normal leading-tight text-white md:text-5xl">Mezun musun? Ağa katıl.</h2>
                  <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/75">
                    Rehberde görünmek, mentor olmak ya da yalnızca haberdar olmak için bize yaz. Hangi bilgilerinin görüneceğini sen
                    seçersin.
                  </p>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
                    Bilgilerin yalnızca açık rızanla ve seçtiğin alanlarla yayınlanır; dilediğin zaman{" "}
                    <a href={NETWORK_LINKS.removal} className="font-medium text-white underline underline-offset-4 hover:text-brand-light">
                      kaldırılmasını isteyebilirsin
                    </a>
                    .
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
                  <a
                    href={NETWORK_LINKS.join}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-brand-navy transition-colors hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                  >
                    <UserPlus className="h-4 w-4" />
                    Ağa katıl
                  </a>
                  <a
                    href={NETWORK_LINKS.mentorApply}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                  >
                    Mentor ol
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
