import Link from "next/link";
import { ArrowRight, ClipboardCheck, Users } from "lucide-react";
import { closesAt, dateTimeLabel, registerHref } from "@/lib/event-registration";
import type { PublicEventForm } from "@/lib/event-registration-data";
import { cn } from "@/lib/utils";

/** Etkinlik kartındaki küçük kayıt etiketi ("Kayıt açık" / "Yedek liste"). Kayıt kapalıysa görünmez. */
export function RegistrationChip({ form, className }: { form: PublicEventForm | undefined; className?: string }) {
  if (!form || form.availability === "closed") return null;
  const waitlist = form.availability === "waitlist";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
        waitlist ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        className,
      )}
    >
      <ClipboardCheck className="h-3.5 w-3.5" />
      {waitlist ? "Yedek liste" : "Kayıt açık"}
    </span>
  );
}

/**
 * Etkinlik sayfasındaki kayıt kutusu. Sayfa statik olduğu için en fazla bir saat bayat kalabilir;
 * asıl denetimi kayıt sayfası ve veritabanı yapar.
 */
export function RegistrationCallout({ form }: { form: PublicEventForm | null }) {
  if (!form || form.availability === "closed") return null;
  const waitlist = form.availability === "waitlist";
  return (
    <div className="mb-10 flex flex-col gap-4 rounded-2xl border border-brand-accent/30 bg-brand-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
      <div>
        <p className="font-semibold text-brand-ink dark:text-white">{waitlist ? "Kontenjan doldu, yedek listeye yazılabilirsin" : "Bu etkinlik için kayıt gerekiyor"}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <span>Son kayıt: {dateTimeLabel(closesAt(form))}</span>
          {form.capacity && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {form.registered}/{form.capacity} kişi
            </span>
          )}
        </p>
      </div>
      <Link
        href={registerHref(form.event_uid)}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light"
      >
        {waitlist ? "Yedek listeye yazıl" : "Kaydol"}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
