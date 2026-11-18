import { BRAND_NODES } from "@/components/brand/brand-mark";

/**
 * Açılış animasyonu: logodaki işaret pasta grafiği gibi çizilir, yükselen çizgi düğüm düğüm
 * ilerler, sonra perde kalkar (~1,4 sn).
 *
 * - Ziyaret başına bir kez oynar: son sayfa açılışından bu yana 30 dakika geçmediyse (sekmeler
 *   arasında ortak) gösterilmez. Sayfa içi geçişlerde kök layout yeniden çizilmediği için hiç oynamaz.
 * - Animasyon tamamen CSS'tir ve kendiliğinden kapanır: JavaScript yüklenmese ya da yavaş
 *   olsa bile site perde arkasında kalmaz. Sayfa içeriği arkada normal şekilde yüklenir.
 * - Aşağıdaki küçük betik perdeden önce çalışır ve gerekirse (`data-intro="off"`) perdeyi hiç
 *   göstermez: ziyaret sürüyorsa, yönetim panelinde ya da tarayıcı depolamaya izin vermiyorsa.
 *   "Hareketi azalt" tercihi ve yazdırma CSS'te ele alınır (globals.css).
 * - ThemeProvider'ın tema betiğinden sonra yer almalı ki perde ilk karede doğru temada çizilsin.
 */
const STORAGE_KEY = "ti-acilis";
const REPEAT_AFTER_MS = 30 * 60 * 1000;

const SCRIPT = `(function(){var d=document.documentElement;try{var n=Date.now(),t=Number(localStorage.getItem("${STORAGE_KEY}"))||0;localStorage.setItem("${STORAGE_KEY}",String(n));if(/^\\/yonetim(\\/|$)/.test(location.pathname)||n-t<${REPEAT_AFTER_MS})d.setAttribute("data-intro","off")}catch(e){d.setAttribute("data-intro","off")}})()`;

// Çizgi 0,3 sn'de başlayıp 0,5 sn'de tamamlanır; her düğüm çizgi ona vardığında belirir.
const LINE_START = 0.3;
const LINE_DURATION = 0.5;
const segments = BRAND_NODES.slice(1).map(([x, y], index) => Math.hypot(x - BRAND_NODES[index][0], y - BRAND_NODES[index][1]));
const total = segments.reduce((sum, length) => sum + length, 0);
const NODE_DELAYS = BRAND_NODES.map((_, index) => {
  const travelled = segments.slice(0, index).reduce((sum, length) => sum + length, 0);
  return (LINE_START + (travelled / total) * LINE_DURATION).toFixed(3);
});

const POINTS = BRAND_NODES.map(([x, y]) => `${x},${y}`).join(" ");
const WEIGHT = 0.05;

export function SiteIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className="site-intro" aria-hidden="true">
        <div className="site-intro__inner">
          <svg viewBox="-1.08 -1.08 2.16 2.16" className="site-intro__mark">
            {/* Kalın çevre çizgisi = dilim: kesik çeyrekli disk, alttan başlayıp saat yönünde dolar */}
            <circle className="site-intro__disc" r="0.5" transform="rotate(90)" />
            <polyline className="site-intro__line" points={POINTS} pathLength={1} strokeWidth={WEIGHT} />
            {BRAND_NODES.map(([x, y], index) => (
              <g key={`${x}-${y}`} className="site-intro__node" style={{ animationDelay: `${NODE_DELAYS[index]}s` }}>
                <circle className="site-intro__ring" cx={x} cy={y} r={WEIGHT * 2.1} />
                <circle className="site-intro__dot" cx={x} cy={y} r={WEIGHT * 1.05} />
              </g>
            ))}
          </svg>
          <span className="site-intro__label">istatistik ticaret</span>
        </div>
      </div>
    </>
  );
}
