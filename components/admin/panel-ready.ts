/**
 * Panel iskeletinin tarayıcıda ne zaman çizildiği (performance.now(); 0 = çizilmedi). Yükleme
 * ekranı yalnızca panel bir süredir açıkken (menüden başka sayfaya geçerken) gecikmeli belirir.
 * Panel ilk açılırken Next içerik alanının yükleme ekranını iskeletten hemen sonra ayrı bir adımda
 * çizer; o ekran gecikmesiz görünmeli ki açılış ekranından geçerken göz kırpmasın. Sunucuda hep 0.
 */
export const panelState = { readyAt: 0 };

const SETTLE_MS = 500;

export function panelSettled() {
  return panelState.readyAt > 0 && performance.now() - panelState.readyAt > SETTLE_MS;
}
