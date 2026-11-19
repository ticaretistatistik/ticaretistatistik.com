import { BRAND_NODES, brandNodeDelays } from "@/components/brand/brand-mark";

// Çizgi 0,35 sn'de başlar, 0,5 sn'de tamamlanır (globals.css → .panel-intro__line ile aynı)
const NODE_DELAYS = brandNodeDelays(0.35, 0.5);
const POINTS = BRAND_NODES.map(([x, y]) => `${x},${y}`).join(" ");
const WEIGHT = 0.07;

/**
 * Yönetim panelinin açılış animasyonu (sitedekinin panel versiyonu, ~1,5 sn): noktalı ızgara
 * üzerinde paneldeki lacivert ikon belirir, içinde logo çizilir, altında ince bir çizgi dolar,
 * sonra perde kalkar. Panel layout'unda durur: sayfa yenilendiğinde ya da siteden panele
 * geçildiğinde oynar, panel içi geçişlerde oynamaz. Tamamen CSS'tir ve kendiliğinden kapanır;
 * arkada panel normal şekilde yüklenir. "Hareketi azalt" tercihinde ve yazdırırken gösterilmez.
 */
export function PanelIntro() {
  return (
    <div className="panel-intro" aria-hidden="true">
      <div className="panel-intro__inner">
        <div className="panel-intro__tile">
          <svg viewBox="-1.08 -1.08 2.16 2.16" className="panel-intro__mark">
            <circle className="panel-intro__disc" r="0.5" transform="rotate(90)" />
            <polyline className="panel-intro__line" points={POINTS} pathLength={1} strokeWidth={WEIGHT} />
            {BRAND_NODES.map(([x, y], index) => (
              <g key={`${x}-${y}`} className="panel-intro__node" style={{ animationDelay: `${NODE_DELAYS[index]}s` }}>
                <circle className="panel-intro__ring" cx={x} cy={y} r={WEIGHT * 2.1} />
                <circle className="panel-intro__dot" cx={x} cy={y} r={WEIGHT * 1.05} />
              </g>
            ))}
          </svg>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <span className="panel-intro__title text-lg font-semibold tracking-tight text-foreground md:text-xl">Yönetim paneli</span>
          <span className="panel-intro__meta font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">İstatistik Topluluğu</span>
        </div>
        <span className="panel-intro__progress" />
      </div>
    </div>
  );
}
