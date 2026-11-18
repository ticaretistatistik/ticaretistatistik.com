/** Sitenin yayındaki adresi: site haritası, robots ve paylaşım görsellerinin tam adresleri için. */
export const SITE_URL = "https://ticaretistatistik.com";

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();
