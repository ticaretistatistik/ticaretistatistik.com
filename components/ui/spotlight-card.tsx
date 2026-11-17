"use client";

import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  /** Spotlight rengi (HSL değişken adı veya herhangi bir CSS rengi). */
  glow?: string;
}

/**
 * İmleci takip eden yumuşak bir ışık hüzmesiyle kartı vurgular.
 * İçindeki link klavyeyle odaklandığında kartın tamamına odak halkası çizilir.
 */
export function SpotlightCard({
  children,
  className,
  glow = "hsl(var(--brand-tint) / var(--spot-alpha))",
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      style={{ "--spot-color": glow } as CSSProperties}
      className={cn(
        "group/spot relative isolate overflow-hidden rounded-2xl border border-border bg-card",
        "transition-[border-color,box-shadow,transform] duration-300 ease-out",
        "hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-xl hover:shadow-black/[0.04] dark:hover:shadow-black/40",
        "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand-accent has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--spot-x, 50%) var(--spot-y, 0%), var(--spot-color), transparent 45%)",
        }}
      />
      {children}
    </div>
  );
}
