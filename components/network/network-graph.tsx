/**
 * Hero görseli: merkezde topluluk, çevresinde öğrenciler, mezunlar ve sektör kümeleri.
 * Merkezden kümelere akan kesikli çizgiler "bağlantıyı" anlatır. Dekoratiftir.
 */
const HUB = { x: 260, y: 205 };

const CLUSTERS = [
  { label: "Öğrenciler", x: 112, y: 92, satellites: [[-58, -34], [-70, 22], [-18, -62], [-44, 64], [30, -58]] },
  { label: "Mezunlar", x: 420, y: 112, satellites: [[62, -30], [70, 26], [18, -60], [48, 62], [-28, -56]] },
  { label: "Sektör", x: 262, y: 352, satellites: [[-96, 20], [96, 14], [-62, 58], [64, 56], [0, 66]] },
] as const;

export function NetworkGraph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 430" aria-hidden="true" className={className}>
      {/* küme içi bağlantılar */}
      {CLUSTERS.map((cluster) =>
        cluster.satellites.map(([dx, dy]) => (
          <line
            key={`${cluster.label}-${dx}-${dy}`}
            x1={cluster.x}
            y1={cluster.y}
            x2={cluster.x + dx}
            y2={cluster.y + dy}
            className="stroke-border"
            strokeWidth="1.5"
          />
        )),
      )}

      {/* merkez ↔ küme bağlantıları: sabit çizgi + akan kesikli çizgi */}
      {CLUSTERS.map((cluster, index) => (
        <g key={cluster.label}>
          <line x1={HUB.x} y1={HUB.y} x2={cluster.x} y2={cluster.y} className="stroke-brand-tint/40" strokeWidth="2" />
          <line
            x1={HUB.x}
            y1={HUB.y}
            x2={cluster.x}
            y2={cluster.y}
            className="animate-dash-flow stroke-brand-accent"
            strokeWidth="2"
            strokeDasharray="4 8"
            strokeLinecap="round"
            style={{ animationDelay: `${index * -0.5}s` }}
          />
        </g>
      ))}

      {/* uydu düğümler */}
      {CLUSTERS.map((cluster) =>
        cluster.satellites.map(([dx, dy], index) => (
          <circle
            key={`${cluster.label}-dot-${index}`}
            cx={cluster.x + dx}
            cy={cluster.y + dy}
            r={index % 2 ? 5 : 7}
            className="fill-card stroke-foreground/30"
            strokeWidth="1.5"
          />
        )),
      )}

      {/* küme etiketleri */}
      {CLUSTERS.map((cluster) => {
        const width = cluster.label.length * 8.6 + 34;
        return (
          <g key={`${cluster.label}-label`}>
            <rect
              x={cluster.x - width / 2}
              y={cluster.y - 17}
              width={width}
              height={34}
              rx={17}
              className="fill-card stroke-border"
              strokeWidth="1.5"
            />
            <circle cx={cluster.x - width / 2 + 16} cy={cluster.y} r={4} className="fill-brand-accent" />
            <text x={cluster.x + 7} y={cluster.y + 5} textAnchor="middle" className="fill-foreground text-[14px] font-semibold">
              {cluster.label}
            </text>
          </g>
        );
      })}

      {/* merkez */}
      <circle cx={HUB.x} cy={HUB.y} r={58} className="fill-brand-tint/20" />
      <circle cx={HUB.x} cy={HUB.y} r={44} className="fill-brand-navy" />
      <image href="/img/brand/icon-app.svg" x={HUB.x - 30} y={HUB.y - 30} width={60} height={60} />
    </svg>
  );
}
