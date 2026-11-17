import Link from "next/link";
import type { ComponentType } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookText,
  Brain,
  Calculator,
  CalendarDays,
  ChartColumn,
  ChartLine,
  ChartPie,
  Clock,
  CodeXml,
  Database,
  FileText,
  FolderArchive,
  Github,
  GraduationCap,
  Instagram,
  Linkedin,
  MapPin,
  Mic,
  Music2,
  Network,
  Sigma,
  Table2,
} from "lucide-react";
import { blog, docs } from "#site/content";
import { getEvents } from "@/lib/calendar";
import { getAuthors } from "@/lib/authors";
import { teamMembers, type TeamMember } from "@/lib/team";
import { getStudyScatter, type StudyScatter } from "@/lib/datasets";
import { cn } from "@/lib/utils";
import { Marquee } from "@/components/ui/marquee";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow, SectionHeading } from "@/components/ui/section-heading";
import { SpotlightCard } from "@/components/ui/spotlight-card";

export const revalidate = 3600;

type Icon = ComponentType<{ className?: string }>;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const TIME_ZONE = "Europe/Istanbul";
const dayFormatter = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", timeZone: TIME_ZONE });
const monthFormatter = new Intl.DateTimeFormat("tr-TR", { month: "short", timeZone: TIME_ZONE });
const yearFormatter = new Intl.DateTimeFormat("tr-TR", { year: "numeric", timeZone: TIME_ZONE });
const postDateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
const decimalFormatter = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

const tools: { name: string; icon: Icon }[] = [
  { name: "Python", icon: CodeXml },
  { name: "R", icon: Sigma },
  { name: "SQL", icon: Database },
  { name: "Power BI", icon: ChartColumn },
  { name: "SPSS", icon: Table2 },
  { name: "JASP", icon: ChartLine },
  { name: "Tableau", icon: ChartPie },
  { name: "TensorFlow", icon: Brain },
];

const docLabels: Record<string, string> = {
  python: "Python",
  r: "R",
  jasp: "JASP",
  spss: "SPSS",
  tableau: "Tableau",
};

const resources: { title: string; text: string; href: string; icon: Icon; note?: string; external?: boolean }[] = [
  { title: "Etkinlik arşivi", text: "Geçmiş zirve, panel ve atölyelerden fotoğraflar ve kayıtlar.", href: "/arsiv", icon: FolderArchive },
  { title: "İstatistik sözlüğü", text: "Öğrencilerin katkısıyla büyüyen açık kaynak terimler sözlüğü.", href: "/sozluk", icon: BookText, note: "Bakımda" },
  { title: "Not hesaplayıcı", text: "Final notunu ve dönem AGNO'nu birkaç tıkla hesapla.", href: "https://hesapla.ticaretistatistik.com", icon: Calculator, external: true },
  { title: "Ders programı", text: "Üniversitenin güncel haftalık ders programı.", href: "https://istanbulticaretuniversitesi.edupage.org/timetable/", icon: CalendarDays, external: true },
];

const socials: { name: string; handle: string; href: string; icon: Icon }[] = [
  { name: "Instagram", handle: "@istatistikticaret", href: "https://instagram.com/istatistikticaret", icon: Instagram },
  { name: "LinkedIn", handle: "/istatistikticaret", href: "https://linkedin.com/company/istatistikticaret", icon: Linkedin },
  { name: "GitHub", handle: "@ticaretistatistik", href: "https://github.com/ticaretistatistik", icon: Github },
  { name: "TikTok", handle: "@istatistikticaret", href: "https://tiktok.com/@istatistikticaret", icon: Music2 },
];

/* -------------------------------------------------------------------------- */
/*                                  Görseller                                 */
/* -------------------------------------------------------------------------- */

// Histogram çubuklarına "örneklem" hissi veren sabit sapmalar (her derlemede aynı şekil çıksın diye rastgele değil).
const SAMPLE_NOISE = [1.3, 0.7, 1.15, 0.9, 1.12, 0.93, 1.06, 0.95, 1.08, 0.94, 1.03, 0.97, 1.0, 1.05, 0.92, 1.07, 0.96, 1.1, 0.88, 1.14, 0.85, 1.2, 0.8, 1.25, 0.75];

function DistributionFigure() {
  const width = 480;
  const height = 250;
  const baseline = 214;
  const maxBar = 186;
  const bins = SAMPLE_NOISE.length;
  const binWidth = width / bins;
  const pdf = (z: number) => Math.exp(-(z * z) / 2);
  const xOf = (z: number) => ((z + 3) / 6) * width;

  const bars = SAMPLE_NOISE.map((noise, i) => {
    const z = -3 + ((i + 0.5) / bins) * 6;
    return { x: i * binWidth, barHeight: Math.min(maxBar, pdf(z) * maxBar * noise), isMode: i === Math.floor(bins / 2), i };
  });

  const curve = Array.from({ length: 61 }, (_, i) => {
    const z = -3 + (i / 60) * 6;
    return `${xOf(z).toFixed(1)},${(baseline - pdf(z) * maxBar).toFixed(1)}`;
  }).join(" ");

  // %95 bölgesi: ±1,96σ arasında eğrinin altında kalan alan
  const CI_Z = 1.96;
  const areaTop = Array.from({ length: 41 }, (_, i) => {
    const z = -CI_Z + (i / 40) * CI_Z * 2;
    return `${xOf(z).toFixed(1)},${(baseline - pdf(z) * maxBar).toFixed(1)}`;
  });
  const area = `M${xOf(-CI_Z).toFixed(1)},${baseline} L${areaTop.join(" L")} L${xOf(CI_Z).toFixed(1)},${baseline} Z`;
  const ciEdgeY = baseline - pdf(CI_Z) * maxBar;

  const ticks = [
    { z: -2, label: "−2σ" },
    { z: -1, label: "−σ" },
    { z: 0, label: "μ" },
    { z: 1, label: "+σ" },
    { z: 2, label: "+2σ" },
  ];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Normal dağılıma uyan bir örneklemin histogramı ve üzerine çizilmiş çan eğrisi"
      className="h-auto w-full text-foreground"
    >
      <defs>
        <linearGradient id="ci-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="[stop-color:hsl(var(--brand-tint))] [stop-opacity:0.55] dark:[stop-opacity:0.28]" />
          <stop offset="100%" className="[stop-color:hsl(var(--brand-tint))] [stop-opacity:0.12] dark:[stop-opacity:0.04]" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#ci-area)" className="animate-fade-in [animation-delay:1100ms]" />
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x + 1.5}
          y={baseline - bar.barHeight}
          width={binWidth - 3}
          height={bar.barHeight}
          rx={2}
          style={{ animationDelay: `${300 + bar.i * 28}ms` }}
          className={cn(
            "origin-bottom animate-bar-grow [transform-box:fill-box]",
            bar.isMode ? "fill-brand-accent" : "fill-brand-navy/[0.12] dark:fill-brand-tint/[0.16]",
          )}
        />
      ))}
      <polyline
        points={curve}
        pathLength={1}
        strokeDasharray="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        className="animate-draw [animation-delay:700ms]"
      />
      {[-CI_Z, CI_Z].map((z) => (
        <line
          key={z}
          x1={xOf(z)}
          x2={xOf(z)}
          y1={baseline}
          y2={ciEdgeY - 10}
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
          className="animate-fade-in opacity-40 [animation-delay:1100ms]"
        />
      ))}
      <line x1="0" x2={width} y1={baseline} y2={baseline} stroke="currentColor" strokeWidth="1" />
      {ticks.map((tick) => (
        <g key={tick.label}>
          <line x1={xOf(tick.z)} x2={xOf(tick.z)} y1={baseline} y2={baseline + 6} stroke="currentColor" strokeWidth="1" />
          <text x={xOf(tick.z)} y={baseline + 24} textAnchor="middle" fill="currentColor" className="font-serif text-[15px] italic">
            {tick.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function ScatterFigure({ data }: { data: StudyScatter }) {
  const width = 320;
  const height = 170;
  const pad = { left: 28, right: 8, top: 10, bottom: 24 };
  const hours = data.points.map((p) => p.hours);
  const minX = Math.floor(Math.min(...hours) / 5) * 5;
  const maxX = Math.ceil(Math.max(...hours) / 5) * 5;
  const minY = Math.floor(Math.min(...data.points.map((p) => p.final)) / 10) * 10;
  const maxY = 100;
  const x = (v: number) => pad.left + ((v - minX) / (maxX - minX)) * (width - pad.left - pad.right);
  const y = (v: number) => height - pad.bottom - ((v - minY) / (maxY - minY)) * (height - pad.top - pad.bottom);
  const line = (v: number) => data.intercept + data.slope * v;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Örnek veri setinde çalışma saati ile final notu arasındaki ilişki: ${data.points.length} öğrenci, korelasyon r = ${decimalFormatter.format(data.r)}`}
      className="h-auto w-full text-muted-foreground"
    >
      {[minY, (minY + maxY) / 2, maxY].map((tick) => (
        <g key={tick}>
          <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeDasharray="3 4" />
          <text x={pad.left - 6} y={y(tick) + 3.5} textAnchor="end" fill="currentColor" className="font-mono text-[9px]">
            {tick}
          </text>
        </g>
      ))}
      {[minX, (minX + maxX) / 2, maxX].map((tick) => (
        <text key={tick} x={x(tick)} y={height - 8} textAnchor="middle" fill="currentColor" className="font-mono text-[9px]">
          {tick}s
        </text>
      ))}
      <line
        x1={x(minX)}
        y1={y(line(minX))}
        x2={x(maxX)}
        y2={y(line(maxX))}
        className="stroke-brand-accent"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {data.points.map((p, i) => (
        <circle key={i} cx={x(p.hours)} cy={y(p.final)} r="3.5" className="fill-foreground/70 stroke-card" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

function NetworkFigure() {
  const nodes = [
    { x: 160, y: 80, r: 10, main: true },
    { x: 70, y: 40, r: 6 },
    { x: 60, y: 120, r: 7 },
    { x: 250, y: 36, r: 7 },
    { x: 262, y: 118, r: 6 },
    { x: 160, y: 18, r: 5 },
    { x: 150, y: 146, r: 5 },
    { x: 20, y: 80, r: 4 },
    { x: 300, y: 76, r: 4 },
  ];
  const edges: [number, number][] = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 7], [2, 7], [3, 8], [4, 8], [1, 5], [4, 6],
  ];
  return (
    <svg viewBox="0 0 320 164" aria-hidden="true" className="h-auto w-full">
      {edges.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} className="stroke-border" strokeWidth="1.5" />
      ))}
      {nodes.map((node, i) => (
        <circle
          key={i}
          cx={node.x}
          cy={node.y}
          r={node.r}
          className={node.main ? "fill-brand-accent" : "fill-card stroke-foreground/40"}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

function Waveform() {
  const heights = [30, 55, 40, 75, 50, 90, 65, 100, 70, 85, 45, 70, 35, 60, 40, 25, 50, 30];
  return (
    <div aria-hidden="true" className="flex h-16 items-center gap-1">
      {heights.map((h, i) => (
        <span
          key={i}
          style={{ height: `${h}%` }}
          className={cn("w-1.5 rounded-full", i === 7 ? "bg-brand-accent" : "bg-foreground/15")}
        />
      ))}
    </div>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toLocaleUpperCase("tr");
}

function TeamTile({ member }: { member: TeamMember }) {
  return (
    <div className="relative h-48 w-40 shrink-0 overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/15">
      {member.image ? (
        <img src={member.image} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-mid to-brand-navy font-serif text-5xl text-white/90">
          {initials(member.name)}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-3 pt-10">
        <p className="text-sm font-semibold leading-tight text-white">{member.name}</p>
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/70">{member.role}</p>
      </div>
    </div>
  );
}

function IconBadge({ icon: Icon }: { icon: Icon }) {
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground shadow-sm">
      <Icon className="h-5 w-5" />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Sayfa                                   */
/* -------------------------------------------------------------------------- */

export default async function Home() {
  const events = await getEvents();
  const upcoming = events.filter((event) => event.status === "upcoming").slice(0, 3);
  const hasUpcoming = upcoming.length > 0;
  const listedEvents = hasUpcoming ? upcoming : events.filter((event) => event.status === "past").slice(-3).reverse();

  const allAuthors = getAuthors();
  const posts = [...blog]
    .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime())
    .slice(0, 3);
  const latestPost = posts[0];

  const docSections = docs
    .filter((doc) => doc.slug !== "index" && !doc.slug.includes("/"))
    .map((doc) => ({ label: docLabels[doc.slug] ?? doc.title, href: doc.permalink }))
    .sort((a, b) => a.label.localeCompare(b.label, "tr"));

  const scatter = getStudyScatter();

  const stats = [
    { value: events.length, label: "Takvimdeki etkinlik" },
    { value: blog.length, label: "Blog yazısı" },
    { value: docs.length, label: "Doküman sayfası" },
    { value: teamMembers.length, label: "Yönetim kurulu üyesi" },
  ].filter((stat) => stat.value > 0);

  return (
    <div className="flex flex-col bg-background">
      {/* ------------------------------------------------------------------ */}
      {/* HERO                                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-20rem] -z-10 h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-tint/35 blur-[140px] dark:bg-brand-tint/[0.10]"
        />

        <div className="container-custom grid grid-cols-1 items-center gap-14 pb-14 pt-10 md:pb-20 md:pt-16 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            {latestPost && (
              <Link
                href={latestPost.permalink}
                className={cn(
                  "group inline-flex max-w-full animate-fade-up items-center gap-2.5 rounded-full border border-border bg-card/80 py-1 pl-1 pr-3 text-sm shadow-sm backdrop-blur transition-colors hover:border-foreground/20",
                  focusRing,
                )}
              >
                <span className="shrink-0 rounded-full bg-brand-accent px-2.5 py-0.5 text-xs font-semibold text-brand-accent-foreground">
                  Yeni yazı
                </span>
                <span className="truncate text-muted-foreground transition-colors group-hover:text-foreground">
                  {latestPost.title}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            )}

            <h1 className="mt-8 animate-fade-up font-serif text-[clamp(2.75rem,6.4vw,5.25rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
              Veriyi{" "}
              <em className="relative whitespace-nowrap italic">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-[-0.08em] bottom-[0.08em] -z-10 h-[0.34em] -rotate-1 rounded-sm bg-brand-tint/55 dark:h-[0.12em] dark:bottom-[0.02em] dark:bg-brand-accent"
                />
                merak eden
              </em>{" "}
              öğrencilerin topluluğu.
            </h1>

            <p className="mt-7 max-w-xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms] md:text-xl">
              İstatistik Topluluğu; etkinlikler, atölyeler ve açık kaynak içeriklerle istatistiği ve veri bilimini
              birlikte öğrenen bir öğrenci topluluğudur.
            </p>

            <div className="mt-10 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
              <Link
                href="/etkinlikler"
                className={cn(
                  "group inline-flex h-12 items-center gap-3 rounded-full bg-brand-accent pl-6 pr-1.5 text-sm font-medium text-brand-accent-foreground shadow-lg shadow-brand-navy/20 transition-colors hover:bg-brand-mid dark:hover:bg-brand-light",
                  focusRing,
                )}
              >
                Etkinlik takvimi
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5 dark:bg-brand-navy/15 motion-reduce:transition-none">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
              <Link
                href="/blog"
                className={cn(
                  "inline-flex h-12 items-center rounded-full border border-border bg-card/70 px-6 text-sm font-medium text-foreground backdrop-blur transition-colors hover:border-foreground/20 hover:bg-muted",
                  focusRing,
                )}
              >
                Blog yazılarını oku
              </Link>
            </div>

            <div className="mt-10 flex animate-fade-up flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground [animation-delay:320ms]">
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                İstanbul Ticaret Üniversitesi
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Sütlüce, İstanbul
              </span>
            </div>
          </div>

          <div className="relative animate-fade-up [animation-delay:200ms] lg:col-span-5">
            <figure className="relative rounded-3xl border border-border bg-card/80 p-5 shadow-2xl shadow-black/[0.06] backdrop-blur-xl dark:shadow-black/60 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-4">
                <span className="font-mono text-xs text-muted-foreground">Şekil 1 · Normal dağılım</span>
                <span className="rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-foreground">
                  μ = 0, σ = 1
                </span>
              </div>
              <DistributionFigure />
              <figcaption className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                Histogram ve normal dağılım eğrisi. Vurgulu çubuk: mod. Gölgeli alan: eğrinin altındaki alanın ~%95&apos;i.
              </figcaption>
            </figure>

            <div className="absolute -left-3 top-[34%] hidden animate-float rounded-2xl border border-border bg-card px-4 py-3 shadow-xl shadow-black/[0.06] dark:shadow-black/50 sm:block lg:-left-10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Güven aralığı</p>
              <p className="mt-0.5 font-serif text-lg text-foreground">%95 · ±1,96σ</p>
            </div>
            <div className="absolute -bottom-9 -right-2 hidden animate-float rounded-2xl border border-border bg-card px-4 py-3 shadow-xl shadow-black/[0.06] [animation-delay:-3s] dark:shadow-black/50 sm:block lg:-right-6">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Simetrik dağılımda</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">Ortalama = Medyan = Mod</p>
            </div>
          </div>
        </div>

        {stats.length > 0 && (
          <div className="container-custom">
            <dl
              className={cn(
                "grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border",
                stats.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3",
              )}
            >
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse gap-1 bg-background/90 p-5 backdrop-blur md:p-7">
                  <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                  <dd className="font-serif text-4xl leading-none text-foreground md:text-5xl">
                    <NumberTicker value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="container-custom pb-16 pt-12 md:pb-24">
          <p className="mb-5 text-center text-sm text-muted-foreground">Atölyelerimizde ve rehberlerimizde kullandığımız araçlar</p>
          <Marquee duration="35s">
            {tools.map(({ name, icon: ToolIcon }) => (
              <span
                key={name}
                className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground"
              >
                <ToolIcon className="h-4 w-4 text-muted-foreground" />
                {name}
              </span>
            ))}
          </Marquee>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* ETKİNLİKLER                                                         */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-t border-border">
        <div className="container-custom py-20 md:py-28">
          <Reveal>
            <SectionHeading
              eyebrow="Takvim"
              title={hasUpcoming ? "Yaklaşan etkinlikler" : "Son etkinlikler"}
              description={
                !hasUpcoming && listedEvents.length > 0
                  ? "Şu an takvimde duyurulmuş yeni bir etkinlik yok. En son yaptıklarımız:"
                  : undefined
              }
              action={{ href: "/etkinlikler", label: "Tüm etkinlikler" }}
            />
          </Reveal>

          {listedEvents.length > 0 ? (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
              {listedEvents.map((event, index) => (
                <li key={event.id}>
                  <Reveal delay={index * 90} className="h-full">
                    <SpotlightCard className="h-full">
                      <Link
                        href={`/etkinlikler/${encodeURIComponent(event.id)}`}
                        className="flex h-full flex-col p-6 focus-visible:outline-none"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex h-[4.5rem] w-[4.5rem] flex-col items-center justify-center rounded-2xl border border-border bg-muted/60">
                            <span className="font-serif text-3xl leading-none text-foreground">
                              {dayFormatter.format(event.rawDate)}
                            </span>
                            <span className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                              {monthFormatter.format(event.rawDate)} {yearFormatter.format(event.rawDate)}
                            </span>
                          </div>
                          {event.status === "upcoming" ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-accent/40 bg-brand-accent/10 px-2.5 py-1 text-xs font-medium text-foreground">
                              <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-accent opacity-75 motion-reduce:animate-none" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-accent" />
                              </span>
                              Yaklaşan
                            </span>
                          ) : (
                            <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
                              Tamamlandı
                            </span>
                          )}
                        </div>

                        <p className="mt-7 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                          {event.category}
                        </p>
                        <h3 className="mt-2 line-clamp-3 text-lg font-semibold leading-snug text-foreground">
                          {event.title}
                        </h3>

                        <div className="mt-auto space-y-2 pt-7 text-sm text-muted-foreground">
                          <p className="flex items-center gap-2.5">
                            <Clock className="h-4 w-4 shrink-0" />
                            {event.time}
                          </p>
                          <p className="flex items-center gap-2.5">
                            <MapPin className="h-4 w-4 shrink-0" />
                            <span className="truncate">{event.location}</span>
                          </p>
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm font-medium text-foreground">
                          Detayları gör
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border transition-colors group-hover/spot:border-brand-accent group-hover/spot:bg-brand-accent group-hover/spot:text-brand-accent-foreground">
                            <ArrowUpRight className="h-4 w-4 transition-transform group-hover/spot:rotate-45 motion-reduce:transition-none" />
                          </span>
                        </div>
                      </Link>
                    </SpotlightCard>
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
              <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mx-auto mt-4 max-w-md text-muted-foreground">
                Takvim şu an boş. Yeni etkinlikleri ilk olarak sosyal medya hesaplarımızdan duyuruyoruz.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* NE YAPIYORUZ — BENTO                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-t border-border bg-card/40">
        <div className="container-custom py-20 md:py-28">
          <Reveal>
            <SectionHeading
              eyebrow="Topluluk"
              title="Ne yapıyoruz?"
              description="Derste öğrendiğimiz teoriyi sahada görmek için bir araya geliyoruz."
            />
          </Reveal>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            <Reveal className="md:col-span-2">
              <SpotlightCard className="h-full">
                <div className="grid h-full grid-cols-1 gap-8 p-7 sm:grid-cols-2 md:p-8">
                  <div className="flex flex-col">
                    <IconBadge icon={CodeXml} />
                    <h3 className="mt-6 text-xl font-semibold text-foreground">Eğitim ve atölyeler</h3>
                    <p className="mb-8 mt-3 leading-relaxed text-muted-foreground">
                      Python, R, SQL ve Power BI üzerine uygulamalı atölyeler ve bootcamp programları düzenliyoruz.
                    </p>
                    <pre className="mt-auto overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-[12px] leading-6 text-muted-foreground">
                      <code>
                        <span className="text-foreground">import</span> pandas <span className="text-foreground">as</span> pd{"\n"}
                        df = pd.read_csv(<span className="text-foreground">&quot;ogrenci-notlari.csv&quot;</span>){"\n"}
                        df.groupby(<span className="text-foreground">&quot;bolum&quot;</span>)[<span className="text-foreground">&quot;final&quot;</span>].mean()
                      </code>
                    </pre>
                  </div>
                  {scatter && (
                    <figure className="flex flex-col justify-end rounded-2xl border border-border bg-background p-4">
                      <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                        <span>çalışma saati × final</span>
                        <span className="rounded-full bg-brand-accent/15 px-2 py-0.5 text-foreground">
                          r = {decimalFormatter.format(scatter.r)}
                        </span>
                      </div>
                      <ScatterFigure data={scatter} />
                      <figcaption className="mt-2 font-mono text-[11px] text-muted-foreground">
                        ogrenci-notlari.csv · n = {scatter.points.length}
                      </figcaption>
                    </figure>
                  )}
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal delay={90}>
              <SpotlightCard className="h-full">
                <div className="flex h-full flex-col p-7 md:p-8">
                  <IconBadge icon={Mic} />
                  <h3 className="mt-6 text-xl font-semibold text-foreground">Zirveler ve paneller</h3>
                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    Sektörde çalışan veri bilimcileri ve istatistikçileri kampüste ağırlıyor, işin gerçekte nasıl
                    yapıldığını onlardan dinliyoruz.
                  </p>
                  <div className="mt-auto pt-8">
                    <Waveform />
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal>
              <SpotlightCard className="h-full">
                <div className="flex h-full flex-col p-7 md:p-8">
                  <IconBadge icon={Network} />
                  <h3 className="mt-6 text-xl font-semibold text-foreground">Mezun ve sektör ağı</h3>
                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    Mezunlarımızla ve sektör profesyonelleriyle bağ kuruyor, staj ve kariyer fırsatları için köprü
                    oluyoruz.
                  </p>
                  <div className="mt-auto pt-6">
                    <NetworkFigure />
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal delay={90} className="md:col-span-2">
              <Link
                href="/ekibimiz"
                className={cn(
                  "group relative isolate flex h-full min-h-[26rem] flex-col overflow-hidden rounded-2xl bg-brand-navy text-white ring-1 ring-transparent dark:ring-white/10 md:flex-row",
                  focusRing,
                )}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 bg-dots text-white/[0.10] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]"
                />

                <div className="relative z-10 flex flex-col justify-between gap-8 p-7 md:w-[44%] md:p-10">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/55">Yönetim kurulu</p>
                    <h3 className="mt-4 font-serif text-3xl font-normal leading-tight text-white md:text-4xl">
                      Topluluğu yürüten ekiple tanış.
                    </h3>
                    <p className="mt-4 text-sm leading-relaxed text-white/65">
                      {teamMembers.length} kişilik ekip; etkinlikleri, içerikleri ve sponsorlukları planlıyor.
                    </p>
                  </div>
                  <span className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-navy transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">
                    Ekiple tanış
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>

                {/* Çapraz, iki yönlü sonsuz akış — dekoratif; kişiler /ekibimiz sayfasında listelenir */}
                <div aria-hidden="true" className="relative h-80 overflow-hidden md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[60%]">
                  <div className="absolute left-1/2 top-1/2 flex w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-[9deg] flex-col gap-4">
                    <Marquee duration="55s" gap="1rem">
                      {teamMembers.map((member) => (
                        <TeamTile key={member.name} member={member} />
                      ))}
                    </Marquee>
                    <Marquee duration="55s" gap="1rem" reverse>
                      {[...teamMembers].reverse().map((member) => (
                        <TeamTile key={member.name} member={member} />
                      ))}
                    </Marquee>
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-brand-navy to-transparent md:inset-y-0 md:left-0 md:right-auto md:h-auto md:w-28 md:bg-gradient-to-r" />
                </div>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* BLOG                                                                */}
      {/* ------------------------------------------------------------------ */}
      {posts.length > 0 && (
        <section className="border-t border-border">
          <div className="container-custom py-20 md:py-28">
            <Reveal>
              <SectionHeading eyebrow="Blog" title="Son yazılar" action={{ href: "/blog", label: "Tüm yazılar" }} />
            </Reveal>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
              {posts.map((post, index) => {
                const authors = (post.authors ?? []).map((id) => allAuthors[id]).filter(Boolean);
                return (
                  <Reveal key={post.slug} delay={index * 90} className="h-full">
                    <SpotlightCard className="h-full">
                      <Link href={post.permalink} className="flex h-full flex-col p-6 focus-visible:outline-none md:p-7">
                        <div className="flex flex-wrap items-center gap-2">
                          {post.date && (
                            <time dateTime={post.date} className="text-sm text-muted-foreground">
                              {postDateFormatter.format(new Date(post.date))}
                            </time>
                          )}
                          {post.tags?.[0] && (
                            <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                              #{post.tags[0]}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-5 font-serif text-2xl font-normal leading-snug text-foreground">{post.title}</h3>
                        {post.description && (
                          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{post.description}</p>
                        )}
                        <div className="mt-auto flex items-center justify-between gap-4 pt-10">
                          {authors.length > 0 ? (
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex shrink-0 -space-x-2">
                                {authors.slice(0, 3).map((author) => (
                                  <img
                                    key={author.key}
                                    src={author.image_url}
                                    alt=""
                                    loading="lazy"
                                    className="h-8 w-8 rounded-full border-2 border-card bg-muted object-cover"
                                  />
                                ))}
                              </div>
                              <p className="truncate text-sm text-muted-foreground">
                                {authors[0].name}
                                {authors.length > 1 && ` +${authors.length - 1}`}
                              </p>
                            </div>
                          ) : (
                            <span />
                          )}
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border transition-colors group-hover/spot:border-brand-accent group-hover/spot:bg-brand-accent group-hover/spot:text-brand-accent-foreground">
                            <ArrowUpRight className="h-4 w-4 transition-transform group-hover/spot:rotate-45 motion-reduce:transition-none" />
                          </span>
                        </div>
                      </Link>
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* KAYNAKLAR                                                           */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-t border-border bg-card/40">
        <div className="container-custom py-20 md:py-28">
          <Reveal>
            <SectionHeading
              eyebrow="Kaynaklar"
              title="Öğrenirken işine yarayacaklar."
              description="Rehberler, araçlar ve geçmiş etkinliklerden kalanlar tek yerde."
            />
          </Reveal>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            <Reveal className="sm:col-span-2 lg:row-span-2">
              <SpotlightCard className="h-full">
                <div className="relative flex h-full flex-col p-7 md:p-9">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_bottom_right,black,transparent_65%)]"
                  />
                  <IconBadge icon={FileText} />
                  <h3 className="mt-6 font-serif text-3xl font-normal text-foreground">
                    <Link href="/docs" className="after:absolute after:inset-0 focus-visible:outline-none">
                      Dokümanlar
                    </Link>
                  </h3>
                  <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
                    Python, R, JASP, SPSS ve Tableau için kurulum ve kullanım rehberleri. Derste ihtiyaç duyduğun
                    yazılımı birkaç adımda kur.
                  </p>
                  <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-10">
                    {docSections.map((section) => (
                      <Link
                        key={section.href}
                        href={section.href}
                        className={cn(
                          "inline-flex h-9 items-center rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-brand-accent hover:bg-brand-accent hover:text-brand-accent-foreground",
                          focusRing,
                        )}
                      >
                        {section.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            {resources.map((resource, index) => {
              const ResourceIcon = resource.icon;
              const body = (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-foreground">
                      <ResourceIcon className="h-[18px] w-[18px]" />
                    </span>
                    {resource.external ? (
                      <ArrowUpRight className="h-5 w-5 text-muted-foreground transition-transform group-hover/spot:-translate-y-0.5 group-hover/spot:translate-x-0.5 group-hover/spot:text-foreground motion-reduce:transition-none" />
                    ) : (
                      <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover/spot:translate-x-0.5 group-hover/spot:text-foreground motion-reduce:transition-none" />
                    )}
                  </div>
                  <h3 className="mt-6 flex items-center gap-2 font-semibold text-foreground">
                    {resource.title}
                    {resource.note && (
                      <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] font-normal uppercase tracking-wider text-muted-foreground">
                        {resource.note}
                      </span>
                    )}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{resource.text}</p>
                </>
              );
              const linkClass = "flex h-full flex-col p-6 focus-visible:outline-none";
              return (
                <Reveal key={resource.href} delay={(index % 2) * 90} className="h-full">
                  <SpotlightCard className="h-full">
                    {resource.external ? (
                      <a href={resource.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        {body}
                        <span className="sr-only">(yeni sekmede açılır)</span>
                      </a>
                    ) : (
                      <Link href={resource.href} className={linkClass}>
                        {body}
                      </Link>
                    )}
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* KATIL                                                               */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-t border-border">
        <div className="container-custom py-20 md:py-28">
          <Reveal>
            <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-navy px-6 py-14 text-white ring-1 ring-transparent dark:ring-white/10 sm:px-10 md:px-14 md:py-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-dots text-white/[0.12] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 -left-24 -z-10 h-80 w-80 rounded-full bg-brand-tint/30 blur-3xl"
              />
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <Eyebrow className="border-white/15 bg-white/10 text-white/70 [&>span]:bg-brand-tint">
                    Bize katıl
                  </Eyebrow>
                  <h2 className="mt-6 font-serif text-4xl font-normal leading-[1.05] text-white md:text-6xl">
                    Aramıza katıl.
                  </h2>
                  <p className="mt-5 max-w-md text-lg leading-relaxed text-white/75">
                    Etkinliklerden haberdar olmak ve bizimle iletişimde kalmak için hesaplarımızı takip et.
                  </p>
                </div>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
                  {socials.map(({ name, handle, href, icon: SocialIcon }) => (
                    <li key={name}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur transition-colors hover:bg-white hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-navy transition-colors group-hover:bg-brand-navy group-hover:text-white">
                          <SocialIcon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{name}</span>
                          <span className="block truncate font-mono text-xs opacity-70">{handle}</span>
                        </span>
                        <ArrowUpRight className="h-5 w-5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                        <span className="sr-only">(yeni sekmede açılır)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
