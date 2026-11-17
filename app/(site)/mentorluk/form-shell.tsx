import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Başvuru sayfalarının ortak iskeleti. */
export function FormShell({
  eyebrow,
  title,
  intro,
  children,
  backHref = "/mentorluk",
  backLabel = "Mentörlük programı",
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,black_10%,transparent_70%)]"
      />
      <div className="mx-auto w-full max-w-3xl px-4 pb-20 pt-10 sm:px-6 md:pt-16">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
        <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl font-normal text-foreground md:text-5xl">{title}</h1>
        <div className="mt-4 max-w-2xl text-muted-foreground">{intro}</div>
        <div className="mt-10 rounded-3xl border border-border bg-card p-6 md:p-10">{children}</div>
      </div>
    </section>
  );
}

export function Notice({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="text-center">
      <h2 className="font-serif text-2xl text-foreground">{title}</h2>
      <div className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{children}</div>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card";
export const secondaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";
