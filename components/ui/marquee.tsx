import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MarqueeProps {
  children: ReactNode;
  className?: string;
  /** Bir turun süresi, ör. "40s". */
  duration?: string;
  /** Öğeler arası boşluk, ör. "1rem". */
  gap?: string;
  /** true ise soldan sağa akar. */
  reverse?: boolean;
}

/**
 * Sonsuz yatay kayan şerit. Üzerine gelince durur; hareket azaltma tercihinde sabit kalır.
 */
export function Marquee({ children, className, duration = "40s", gap = "1rem", reverse = false }: MarqueeProps) {
  return (
    <div
      style={{ "--duration": duration, "--gap": gap } as CSSProperties}
      className={cn(
        "group flex gap-[var(--gap)] overflow-hidden",
        "[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]",
        className,
      )}
    >
      {[0, 1].map((copy) => (
        <div
          key={copy}
          aria-hidden={copy === 1 ? true : undefined}
          className={cn(
            "flex min-w-full shrink-0 items-center justify-around gap-[var(--gap)] animate-marquee group-hover:[animation-play-state:paused]",
            reverse && "[animation-direction:reverse]",
          )}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
