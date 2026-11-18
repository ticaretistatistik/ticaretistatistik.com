import { cn } from "@/lib/utils";

/**
 * Logodaki işaret: sağ alt çeyreği kesik disk + içinden geçen 5 düğümlü yükselen çizgi.
 * Oranlar resmi logodan ölçüldü (disk yarıçapına göre normalize).
 */
export const BRAND_NODES: [number, number][] = [
  [-0.874, 0.478],
  [-0.511, 0.159],
  [-0.274, -0.293],
  [0.13, -0.536],
  [0.519, -0.856],
];

interface BrandMarkProps {
  className?: string;
  /** Disk rengi (CSS rengi). */
  disc?: string;
  /** Çizgi ve düğüm rengi (CSS rengi). */
  line?: string;
  /** Çizgi kalınlığı (disk yarıçapına oranla). Küçük kullanımlarda kalınlaştırın. */
  weight?: number;
  title?: string;
}

export function BrandMark({ className, disc = "currentColor", line = "#fff", weight = 0.035, title }: BrandMarkProps) {
  const points = BRAND_NODES.map(([x, y]) => `${x},${y}`).join(" ");
  const nodeOuter = weight * 2.1;
  const nodeInner = weight * 1.05;
  return (
    <svg
      viewBox="-1.08 -1.08 2.16 2.16"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cn("h-auto w-full", className)}
    >
      <path d="M0 0 L0 1 A1 1 0 1 1 1 0 Z" fill={disc} />
      <polyline points={points} fill="none" stroke={line} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
      {BRAND_NODES.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={nodeOuter} fill={line} />
          <circle cx={x} cy={y} r={nodeInner} fill={disc} />
        </g>
      ))}
    </svg>
  );
}
