/**
 * Yasal metinlerde kullanılan ortak bilgiler. Veri sorumlusu ya da iletişim bilgisi
 * değişirse yalnızca burayı güncelleyin; metinlerdeki "Son güncelleme" tarihini de değiştirin.
 */
export const LEGAL = {
  controller: "İstanbul Ticaret Üniversitesi İstatistik Topluluğu",
  shortName: "Topluluk",
  email: "ticaretstat@gmail.com",
  address: "Sütlüce Yerleşkesi, İmrahor Cd. No:90, 34445 Beyoğlu/İstanbul",
  site: "ticaretistatistik.com",
  updated: "22 Kasım 2026",
};

export const LEGAL_PAGES = [
  { href: "/kvkk", label: "KVKK Aydınlatma Metni" },
  { href: "/gizlilik", label: "Gizlilik Politikası" },
  { href: "/kullanim-kosullari", label: "Kullanım Koşulları" },
] as const;
