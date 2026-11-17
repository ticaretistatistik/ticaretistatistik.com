export interface TeamMember {
  name: string;
  role: string;
  /** Kısa tanıtım (data/team.json'dan taşındı). */
  bio?: string | null;
  image?: string | null;
  linkedin?: string | null;
  github?: string | null;
  medium?: string | null;
  website?: string | null;
}

export const teamMembers: TeamMember[] = [
  {
    name: "Yiğit Efe Avcı",
    role: "Başkan",
    bio: "Topluluğun genel vizyonunu belirler ve stratejik hedeflere ulaşılmasını sağlar. Yenilikçi projeler ve kurumsal işbirliklerine öncülük eder.",
    image: "/static/img/team/YigitEfeAvci.jpg",
    linkedin: "https://linkedin.com/in/yigitefeavci",
    github: "https://github.com/yigit433",
    medium: null,
    website: "https://yigit433.vercel.app/",
  },
  {
    name: "Melike Çumak",
    role: "Başkan Yardımcısı",
    bio: "Yönetim stratejilerinin uygulanmasına destek olur. Topluluk içi iletişimi ve etkinliklerin planlama aşamalarındaki organizasyonu yönetir.",
    image: "/static/img/team/MelikeCumak.jpg",
    linkedin: "https://www.linkedin.com/in/melike-%C3%A7umak-29a51b331/",
    github: null,
    medium: null,
  },
  {
    name: "İkra Demir",
    role: "Başkan Yardımcısı",
    bio: "Topluluğun operasyonel süreçlerini koordine eder. Birimler arası uyumu sağlayarak projelerin ve etkinliklerin eksiksiz yürütülmesini üstlenir.",
    image: "/static/img/team/IkraDemir.jpg",
    linkedin: "https://www.linkedin.com/in/g-ikra-demir-425a33339/",
    github: null,
    medium: null,
  },
  {
    name: "Ezgi Hale Öztürk",
    role: "Veri ve Gelişim Birimi Başkanı",
    bio: "İstatistik ve veri bilimi eğitimlerinin içeriklerini tasarlar. Üyelerin teknik yetkinliklerini artıracak atölye ve gelişim programlarını yürütür.",
    image: "/static/img/team/EzgiHaleOzturk.jpg",
    linkedin: "https://www.linkedin.com/in/ezgihale%C3%B6zt%C3%BCrk123/",
    github: null,
    medium: null,
  },
  {
    name: "Aslı Süveybe Öz",
    role: "Veri ve Gelişim Birimi Başkan Yardımcısı",
    bio: "Eğitim ve atölye programlarının planlanmasına destek olur. Ders notları ve eğitim materyallerinin hazırlanmasında birim başkanıyla birlikte çalışır.",
    image: null,
    linkedin: "https://www.linkedin.com/in/asl%C4%B1-s%C3%BCveybe-%C3%B6z-a3554b388/",
    github: null,
    medium: null,
  },
  {
    name: "Öznur Irmak",
    role: "Veri ve Gelişim Birimi Başkan Yardımcısı",
    bio: "Atölye ve eğitim etkinliklerinin yürütülmesine destek olur. Uygulamalı çalışmalar için örnek veri setleri ve alıştırmaların hazırlanmasında birimle birlikte çalışır.",
    image: "/static/img/team/OznurIrmak.jpg",
    linkedin: null,
    github: null,
    medium: null,
  },
  {
    name: "Burcu Avcu",
    role: "Tasarım ve Sosyal Medya Birimi Başkanı",
    bio: "Topluluğun marka kimliğini ve dijital görünürlüğünü yönetir. Özgün tasarımlar hazırlayarak sosyal medya stratejilerine yön verir.",
    image: "/static/img/team/BurcuAvcu.jpg",
    linkedin: "https://www.linkedin.com/in/burcu-avcu-b2939b389/",
    github: null,
    medium: null,
  },
  {
    name: "Nisa Nur Vanlı",
    role: "Tasarım ve Sosyal Medya Birimi Başkan Yardımcısı",
    bio: "Etkinlik duyuruları ve sosyal medya içeriklerinin hazırlanmasına destek olur. Görsellerin marka kimliğine uygun üretilmesinde birim başkanıyla birlikte çalışır.",
    image: null,
    linkedin: null,
    github: null,
    medium: null,
  },
  {
    name: "Elif Nur Yıldırım",
    role: "Sponsorluk ve Organizasyon Birimi Başkanı",
    bio: "Etkinliklerin operasyonel süreçlerini planlar. Kurumsal ağ kurarak topluluğa sponsorluk ve kaynak yönetimi konularında destek sağlar.",
    image: "/static/img/team/ElifNurYildirim.jpg",
    linkedin: "https://www.linkedin.com/in/elifnuryildirim-istatistik/",
    github: null,
    medium: null,
  },
  {
    name: "Tuana Uzunlar",
    role: "Sponsorluk ve Organizasyon Birimi Başkan Yardımcısı",
    bio: "Sponsor ve paydaşlarla iletişim süreçlerine destek olur. Etkinliklerin organizasyon ve lojistik planlamasında birim başkanıyla birlikte çalışır.",
    image: "/static/img/team/TuanaUzunlar.jpg",
    linkedin: null,
    github: null,
    medium: null,
  },
];

/** Yönetim kurulu dönemi */
export const TEAM_PERIOD = "2026–2027";

export interface TeamGroup {
  name: string;
  members: TeamMember[];
}

/**
 * Üyeleri görevlerindeki birim adına göre gruplar.
 * "… Birimi Başkanı" → o birim; birimsiz "Başkan" / "Başkan Yardımcısı" → Başkanlık.
 * Grupların sırası, üyelerin listedeki ilk görünme sırasıdır.
 */
export function groupTeam(members: TeamMember[] = teamMembers): TeamGroup[] {
  const groups = new Map<string, TeamMember[]>();
  for (const member of members) {
    const match = member.role.match(/^(.*?Birimi)(?=\s|$)/);
    const name = match ? match[1] : "Başkanlık";
    groups.set(name, [...(groups.get(name) ?? []), member]);
  }
  return Array.from(groups, ([name, list]) => ({ name, members: list }));
}
