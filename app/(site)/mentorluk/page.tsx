import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Handshake, MessagesSquare, UserPlus, UserRound } from "lucide-react";
import { MentorCard } from "@/components/mentorship/parts";
import { Eyebrow } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { getPublicMentors } from "@/lib/mentorship-data";
import { cn } from "@/lib/utils";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Mentörlük Programı",
  description: "İstatistik öğrencilerini sektördeki mezunlar ve profesyonellerle buluşturan ücretsiz mentörlük programı.",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const steps = [
  { icon: ClipboardList, title: "Başvur", text: "Google hesabınla giriş yap; hedefini, ilgi alanlarını ve istersen tercih ettiğin mentörü yaz." },
  { icon: Handshake, title: "Eşleş", text: "Veri ve Gelişim Birimi başvurunu inceler ve seni alanına uygun bir mentörle eşleştirir." },
  { icon: MessagesSquare, title: "Görüş", text: "Mentörün kabul edince iletişim bilgileri iki tarafa da açılır; görüşme sıklığını birlikte belirlersiniz." },
];

const faqs = [
  { q: "Kimler başvurabilir?", a: "Program İstatistik Topluluğu'nun öğrencilerine yöneliktir. Başvuru koşulları ve dönem takvimi topluluk duyurularında paylaşılır." },
  { q: "Bilgilerim kimlerle paylaşılır?", a: "Başvurunu yalnızca topluluk yönetimi ve eşleştiğin mentör görür. E-posta adresin, mentörün talebini kabul ettikten sonra yalnızca ona gösterilir." },
  { q: "Bir mentörü seçebilir miyim?", a: "Evet, listeden bir tercih yapabilirsin. Birim tercihini dikkate alır; mentörün kontenjanı doluysa sana en uygun başka bir mentör önerilir." },
  { q: "Mentör nasıl olunur?", a: "Mezunlarımız ve sektör profesyonelleri “Mentör ol” formundan başvurur. Topluluk yönetimi onayladıktan sonra profilin listede görünür ve mentör panelin açılır." },
];

export default async function MentorshipPage() {
  const mentors = await getPublicMentors();
  const openCount = mentors.filter((mentor) => mentor.accepting && mentor.open_slots > 0).length;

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
        <div className="container-custom pb-14 pt-12 md:pb-20 md:pt-20">
          <Eyebrow className="animate-fade-up">Mezun ve sektör ağı</Eyebrow>
          <h1 className="mt-6 max-w-3xl animate-fade-up font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
            Yolu yürümüş birinden dinle.
          </h1>
          <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
            Kariyer planı, staj başvurusu, yüksek lisans ya da ilk iş görüşmesi… Mentörlük programımız seni sektördeki mezunlarımız ve
            profesyonellerle buluşturur.
          </p>
          <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
            <Link
              href="/mentorluk/basvuru"
              className={cn("inline-flex h-12 items-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light", focusRing)}
            >
              <UserRound className="h-4 w-4" />
              Mentör talep et
            </Link>
            <Link
              href="/mentorluk/mentor-ol"
              className={cn("inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted", focusRing)}
            >
              <UserPlus className="h-4 w-4" />
              Mentör ol
            </Link>
            <Link href="/hesabim" className={cn("ml-1 inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground", focusRing)}>
              Başvurumu takip et
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* NASIL İŞLER */}
      <section className="border-t border-border bg-card/40">
        <ol className="container-custom grid grid-cols-1 gap-4 py-12 sm:grid-cols-3 md:py-16 lg:gap-5">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Reveal delay={index * 80} className="h-full">
                <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-4xl leading-none text-brand-accent">{String(index + 1).padStart(2, "0")}</span>
                    <step.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <h2 className="mt-6 font-semibold text-foreground">{step.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* MENTÖRLER */}
      <section id="mentorler" aria-labelledby="mentorler-baslik" className="scroll-mt-24 border-t border-border">
        <div className="container-custom py-14 md:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="mentorler-baslik" className="font-serif text-3xl font-normal text-foreground md:text-[2.5rem]">
                Mentörlerimiz
              </h2>
              <p className="mt-2 text-muted-foreground">
                {mentors.length ? `${mentors.length} mentör · ${openCount} mentörün kontenjanı açık` : "Mentör kadromuz oluşuyor."}
              </p>
            </div>
          </div>

          {mentors.length ? (
            <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {mentors.map((mentor) => (
                <li key={mentor.profile_id}>
                  <MentorCard mentor={mentor} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 rounded-3xl border border-dashed border-border bg-card/60 p-8 text-center md:p-12">
              <Handshake className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
                İlk mentörlerimiz yakında burada. Başvurunu şimdiden bırakabilirsin; mentörler katıldıkça seni eşleştireceğiz.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/mentorluk/basvuru" className={cn("inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground", focusRing)}>
                  Mentör talep et
                </Link>
                <Link href="/mentorluk/mentor-ol" className={cn("inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground", focusRing)}>
                  Mentör ol
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SSS */}
      <section aria-labelledby="sss" className="border-t border-border bg-card/40">
        <div className="container-custom grid grid-cols-1 gap-10 py-14 md:py-20 lg:grid-cols-12">
          <h2 id="sss" className="font-serif text-3xl font-normal text-foreground lg:col-span-4 md:text-[2.5rem]">
            Sıkça sorulanlar
          </h2>
          <dl className="divide-y divide-border rounded-2xl border border-border bg-card lg:col-span-8">
            {faqs.map((item) => (
              <div key={item.q} className="p-6">
                <dt className="font-semibold text-foreground">{item.q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
