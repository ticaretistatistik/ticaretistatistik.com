// Google Analytics ve çerez onayı (yalnızca tarayıcıda kullanılır).
//
// GA, ziyaretçi çerez uyarısında "Kabul et" demedikçe hiç yüklenmez (Consent Mode'un "temel"
// kullanımı): onaydan önce Google'a hiçbir istek gitmez. Reklam özellikleri ve Google sinyalleri
// kapalıdır. Yönetim paneli sayfaları ölçülmez; panel adresleri (ör. kullanıcı kimlikleri) Google'a gitmez.

/** Ölçüm kimliği biçimi (ör. G-AB12CD34EF). */
export const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;

/** NEXT_PUBLIC_GA_ID ortam değişkeni; tanımlı (ve geçerli) değilse GA da çerez uyarısı da tamamen kapalıdır. */
const configuredId = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
export const GA_ID = GA_ID_PATTERN.test(configuredId) ? configuredId : null;

const CONSENT_KEY = "ti-cerez-tercihi";
/** Tercih 6 ay geçerli; sonra çerez uyarısı yeniden sorulur. */
const CONSENT_MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000;
const PANEL_PATH = /^\/yonetim(\/|$)/;

/** Altbilgideki "Çerez tercihleri" bağlantısının çerez uyarısını yeniden açması için. */
export const OPEN_CONSENT_EVENT = "ti:cerez-tercihleri";
export const openConsentSettings = () => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));

export interface ConsentChoice {
  analytics: boolean;
  at: string;
}

/** Kayıtlı ve süresi dolmamış tercih; yoksa (ya da tarayıcı depolamaya izin vermiyorsa) null. */
export function readConsent(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ConsentChoice>;
    const at = typeof value.at === "string" ? Date.parse(value.at) : NaN;
    if (typeof value.analytics !== "boolean" || !Number.isFinite(at) || Date.now() - at > CONSENT_MAX_AGE_MS) return null;
    return { analytics: value.analytics, at: value.at as string };
  } catch {
    return null;
  }
}

export function writeConsent(analytics: boolean) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics, at: new Date().toISOString() }));
  } catch {
    // Depolama kapalıysa tercih bu sayfa için geçerli olur; sonraki ziyarette yeniden sorulur.
  }
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let loadedId: string | null = null;
let optedOut = false;

const disableKey = (id: string) => `ga-disable-${id}` as const;

/** GA'nın gönderim anında baktığı kapatma bayrağını güncel adrese ve tercihe göre ayarlar. */
function syncDisableFlag() {
  if (!loadedId) return;
  (window as unknown as Record<string, boolean>)[disableKey(loadedId)] = optedOut || PANEL_PATH.test(location.pathname);
}

/**
 * Sayfa geçişlerinde (pushState/replaceState/geri tuşu) bayrağı GA görmeden önce günceller.
 * GA kendi geçiş dinleyicisini bu sarmalayıcının üstüne kurar ve adres değiştikten sonra ölçer;
 * böylece panele geçildiğinde sayfa görüntüleme gönderilmez.
 */
function installNavigationGuard() {
  for (const method of ["pushState", "replaceState"] as const) {
    const original = history[method];
    history[method] = function (this: History, ...args: Parameters<History["pushState"]>) {
      const result = original.apply(this, args);
      syncDisableFlag();
      return result;
    };
  }
  window.addEventListener("popstate", syncDisableFlag);
}

export function loadGoogleAnalytics(id: string) {
  optedOut = false;
  if (loadedId) {
    // Daha önce reddedip yeniden kabul edildi: ölçümü sürdür
    syncDisableFlag();
    window.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }
  if (!GA_ID_PATTERN.test(id)) return;
  loadedId = id;
  syncDisableFlag();
  installNavigationGuard();

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js, dizi değil `arguments` nesnesi bekler
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

/** Onay geri alındığında ölçümü durdurur ve GA çerezlerini (_ga, _ga_…) siler. */
export function stopGoogleAnalytics() {
  optedOut = true;
  syncDisableFlag();
  window.gtag?.("consent", "update", { analytics_storage: "denied" });

  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  // GA çerezi en üst alan adına (.ticaretistatistik.com) yazar; olası tüm alan adlarında sil
  const labels = location.hostname.split(".");
  const domains = [""].concat(labels.slice(0, -1).map((_, index) => `.${labels.slice(index).join(".")}`));
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}
