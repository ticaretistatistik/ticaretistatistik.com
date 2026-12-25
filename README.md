# Ticaret İstatistik

İstanbul Ticaret Üniversitesi İstatistik Bölümü öğrencileri için hazırlanan açık kaynak yardımcı doküman ve topluluk portalı. Ders notları, topluluk etkinlikleri, yönetim kurulu, blog yazıları ve arşivlere tek bir noktadan modern bir arayüzle erişim sağlar.

**Canlı URL:** [ticaretistatistik.com](https://ticaretistatistik.com)

## İçindekiler

1. [Proje Hakkında](#proje-hakkında)
2. [Teknoloji Yığını](#teknoloji-yığını)
3. [Gereksinimler](#gereksinimler)
4. [Kurulum](#kurulum)
5. [Geliştirme](#geliştirme)
6. [Proje Yapısı](#proje-yapısı)
7. [İçerik Yönetimi (MDX)](#i̇çerik-yönetimi-mdx)
8. [Veritabanı (Supabase)](#veritabanı-supabase)
9. [Yönetim Paneli](#yönetim-paneli)
10. [Mentörlük Programı](#mentörlük-programı)
11. [Mezun Ağı ve Yasal Metinler](#mezun-ağı-ve-yasal-metinler)
12. [İstatistik Sözlüğü](#i̇statistik-sözlüğü)
13. [Duyuru Bileti](#duyuru-bileti)
14. [Bakım Modu](#bakım-modu)
15. [E-posta](#e-posta)
16. [Üyelik Kartı](#üyelik-kartı)
17. [Etkinlik Görselleri](#etkinlik-görselleri)
18. [Katılım Belgeleri](#katılım-belgeleri)
19. [Site Haritası ve Ziyaret İstatistikleri](#site-haritası-ve-ziyaret-i̇statistikleri)
20. [Araçlar](#araçlar)
21. [Tasarım Sistemi](#tasarım-sistemi)
22. [Katkıda Bulunma Rehberi](#katkıda-bulunma-rehberi)
23. [Lisans](#lisans)

## Proje Hakkında

Önceki altyapısından (Docusaurus) tamamen modern bir **Next.js (App Router)** mimarisine geçiş yapan sitemiz; hız, esneklik ve daha zengin kullanıcı deneyimi sunar. Site üzerinden; ders dokümanları, blog yazıları, etkinlik takvimleri (Google Calendar API entegrasyonlu), geçmiş panel arşivleri ve topluluk iletişim araçlarına ulaşılabilmektedir.

## Teknoloji Yığını

- **Next.js 15 (App Router)** — Sunucu tarafı render (SSR) ve gelişmiş sayfa yönlendirmesi
- **React 19** — Modern arayüz inşası
- **Tailwind CSS v3** — Utility-first, marka renklerine göre özelleştirilmiş stil sistemi
- **Velite** — Yüksek performanslı ve tipli (type-safe) Markdown/MDX içerik yönetimi
- **Lucide React** — Minimalist ve modern ikon seti
- **Radix UI** — Erişilebilir ve stil bağımsız UI (Search Modal vb. bileşenler)
- **Google Calendar API v3** — Dinamik "Etkinlikler" sayfası entegrasyonu

## Gereksinimler

- [Git](https://git-scm.com/downloads)
- [Node.js ≥ 20](https://nodejs.org/en/download/) (`node -v` ile kontrol edebilirsin)

## Kurulum

```bash
git clone git@github.com:ticaretistatistik/ticaretistatistik.com.git
cd ticaretistatistik.com
npm install
```

### Çevre Değişkenleri (.env)

Etkinlikler sayfasının düzgün çalışabilmesi için `.env` dosyasını oluşturmanız ve Google Takvim bilgilerinizi eklemeniz gerekmektedir:

```env
GOOGLE_CALENDAR_API_KEY="Sizin_Google_API_Anahtarınız"
GOOGLE_CALENDAR_ID="ticaretstat@gmail.com"
```
*(Not: Bu bilgiler girilmezse Etkinlikler sayfası hata vermez, yalnızca "planlanmış etkinlik bulunmuyor" tasarımı gösterir.)*

## Geliştirme

```bash
npm run dev      # Development sunucusunu başlatır: http://localhost:3000
npm run build    # Production (canlı) çıktısını üretir ve Velite MDX dosyalarını derler
npm run start    # Derlenmiş production çıktısını yerelde sunar
```

## Proje Yapısı

```text
.
├── app/                    # Next.js App Router sayfaları (page.tsx, layout.tsx)
│   ├── (marketing)/        # Anasayfa
│   ├── arsiv/              # Etkinlik ve video arşivi
│   ├── blog/               # Blog rotaları
│   ├── docs/               # Eğitim dokümanları
│   ├── ekibimiz/           # Takım sayfası
│   └── etkinlikler/        # Dinamik Google Takvim etkinlikleri
├── components/             # Tekrar kullanılabilir UI bileşenleri (Navbar, Footer, VideoGallery)
├── content/                # Velite ile yönetilen MDX/Markdown dosyaları (blog, docs, archive)
├── lib/                    # Helper fonksiyonları ve statik datalar (team.ts, calendar.ts)
├── public/                 # Statik varlıklar (favicon vb.)
├── static/                 # Genel proje içi görseller (static/img/)
├── velite.config.ts        # MDX içerik şeması ve yapılandırması
└── tailwind.config.ts      # Tailwind CSS yapılandırması (Marka renkleri vb.)
```

## İçerik Yönetimi (MDX)

Blog yazıları, dokümanlar ve arşiv verileri artık `content/` klasörü altından yönetilmektedir.

### Yeni Blog Yazısı Ekleme
Blog yazıları artık veritabanında tutulur ve **yönetim panelinden** yazılır: `/giris` adresinden Google hesabınla giriş yap, `/yonetim/yazilar` → **Yeni yazı**. Ayrıntılar için [Yönetim Paneli](#yönetim-paneli) bölümüne bakın. (`blog/` klasöründeki eski MDX yazıları `npm run blog:import` ile veritabanına aktarıldı; bu klasör artık sitede kullanılmıyor.)

### Proje veya Anket Ekleme (Veri ve Gelişim Birimi)

Projeler ve anketler veritabanında tutulur ve **yönetim panelinden** eklenir: `/yonetim/projeler` → **Yeni proje**. Sitede `/projeler` sayfasında listelenir, her biri `/projeler/<adres>` sayfasında açılır.

| Alan | Açıklama |
| --- | --- |
| Tür ve durum | **Proje** (planlanıyor, devam ediyor, yayında, bakımda, tamamlandı) ya da **anket** (yanıtlara açık, kapandı, sonuçlar açıklandı) |
| Tarihler | Başlangıç / yayın tarihi; anketlerde son yanıt günü |
| Ekip | Kişiler listesinden seçilir; her kişiye projedeki görevi yazılır (ör. Proje lideri) ve sıralanabilir. Sitede proje sayfasında "Proje ekibi" olarak görünür |
| Bağlantılar | Proje sayfasının başındaki düğmeler; ilki ana düğmedir. Adresler `https://` ya da site içi `/…` olmalı |
| Anket bilgileri | Form adresi, süre, soru ve yanıt sayısı. "Yanıtlara açık" anketlerde "Ankete katıl" düğmesi forma gider ve anket liste sayfasının en üstünde öne çıkar |
| Sonuçlar | Her soru için seçenekler ve değerleri (`%` ya da `kişi`); sitede çubuk grafik olarak gösterilir |
| Bulgular | Yalnızca anketlerde: sonuçlardan çıkan başlıca bulgular. Sitede sonuç grafiklerinin üstünde, ayrı ve vurgulu bir "Bulgular" bölümü olarak gösterilir; boşsa bölüm görünmez |
| Açıklama / Anket hakkında | Projelerde açıklama; anketlerde amaç, hedef kitle ve yöntem (sitede "Anket hakkında" başlığıyla, grafiklerden sonra). Yazılardaki Tiptap düzenleyicisiyle yazılır (Markdown olarak saklanır) |

- **Yetki:** yönetici ve editörler tüm projeleri yayınlar. Yazarlar proje açabilir ve incelemeye gönderebilir; ayrıca **ekibine atandıkları** projeleri (kişi kayıtları panel hesaplarına bağlıysa) taslak ya da incelemedeyken düzenleyebilir.
- **Kişiler (`/yonetim/kisiler`, yönetici ve editör):** blog yazarları ve proje ekipleri bu ortak listeden seçilir (ad, unvan, bağlantı, fotoğraf). Yönetici bir kişiyi panel hesabına bağlayabilir. Bir projede ya da yazıda geçen kişi silinemez.
- `projeler/` klasöründeki eski MDX dosyaları `npm run projects:import` ile veritabanına aktarıldı (ekip üyeleri de kişi listesine eklendi); bu klasör artık sitede kullanılmıyor.

## Veritabanı (Supabase)

Site, Vercel Marketplace üzerinden bağlanan bir Supabase (Postgres) veritabanı kullanır; bölge **Frankfurt (eu-central-1)**. Bağlantı bilgileri Vercel projesinde tanımlıdır, repoda tutulmaz.

```bash
npx vercel link              # bir kez: klasörü Vercel projesine bağla
npx vercel env pull .env.local
npm run db:check             # bağlantıyı ve erişim kurallarını (RLS) doğrula
```

| Komut | Ne yapar |
| --- | --- |
| `npm run db:push` | `supabase/migrations/` içindeki yeni SQL dosyalarını veritabanına uygular (`-- --dry-run` ile önce kontrol edin) |
| `npm run db:types` | Şemadan `lib/supabase/database.types.ts` tiplerini yeniden üretir |
| `npm run db:check` | Bağlantıyı, bölgeyi ve erişim kurallarını test eder |

- **Şema değişikliği:** `supabase/migrations/` altına yeni bir `YYYYMMDDHHMMSS_aciklama.sql` dosyası ekleyin, `db:push` ve ardından `db:types` çalıştırın. Uygulanmış bir migration dosyasını sonradan düzenlemeyin.
- **İstemciler:** sayfa ve sunucu kodunda `lib/supabase/server.ts`, tarayıcıda `lib/supabase/client.ts`; yalnızca kullanıcı oturumu olmayan sunucu işleri için gizli anahtarlı `lib/supabase/admin.ts`.
- **Roller:** `profiles.role` alanı `admin`, `editor`, `author` ya da boş (panel erişimi yok) olabilir. Kullanıcılar kendi rollerini değiştiremez; ilk yönetici Supabase SQL editöründen atanır.

## Yönetim Paneli

`/yonetim` altındaki panelde blog yazıları yazılır, önizlenir ve yayınlanır. Giriş yalnızca **Google hesabıyla** yapılır (`/giris`); ad ve profil fotoğrafı Google'dan alınır.

| Rol | Yetki |
| --- | --- |
| **Yönetici** (`admin`) | Her şey; rol atar, yazı siler |
| **Editör** (`editor`) | Tüm yazıları düzenler ve yayınlar (yönetim kurulu) |
| **Yazar** (`author`) | Kendi yazılarını yazar, incelemeye gönderir; yayınlayamaz (birim üyeleri) |

- **Yeni üye ekleme:** bir yönetici `/yonetim/kullanicilar` sayfasındaki **Üye davet et** alanına kişinin Google hesabının e-postasını yazıp rolünü seçer. Kişi `/giris` sayfasından bu adresle Google'a girdiğinde doğrudan o rolle panele erişir. Davet edilmeden Google ile giren biri (ör. mentörlük için gelen öğrenci) rolsüz bir hesap açar ve yönetim panelinde hiçbir şey göremez.
- **Rol değiştirme / erişimi kaldırma:** aynı sayfadaki listeden rol seçilir; "Rol yok" erişimi kaldırır.
- **Kullanıcıyı silme:** listedeki çöp kutusu düğmesi hesabı sistemden tamamen kaldırır (hiç giriş yapmamış davetlilerde daveti geri alır). Açık oturumu hemen geçersiz olur; yazdığı yazılar, projeler ve yüklediği dosyalar sitede kalır, kişi listesindeki kaydı panel hesabından ayrılır. Yönetici kendi hesabını silemez. Tekrar eklemek için yeniden davet gerekir.
- **Komut satırından:** `npm run role -- ad@gmail.com admin` (`admin`, `editor`, `author` veya `yok`). Hesap yoksa davet gibi oluşturur; ilk yöneticiyi atamak için kullanılır.
- **Düzenleyici (Tiptap):** yazı, sitede görüneceği tipografiyle yazılır. Araç çubuğu, metni seçince açılan biçim menüsü, `/` ile blok menüsü (başlık, liste, alıntı, kod, tablo, görsel, çizgi), `⌘K` ile bağlantı ve Markdown kısayolları (`## `, `- `, `> `, ```` ``` ````) vardır. Görseller (PNG/JPG/WebP/GIF, en fazla 10 MB) sürükle-bırak, yapıştırma ya da düğmeyle Supabase Storage'daki `media` kovasına yüklenir; görsele açıklama ve bağlantı verilebilir.
- **İçerik Markdown olarak saklanır.** Düzenleyici Markdown'ı okuyup yine Markdown yazar (`components/admin/editor/`); sitedeki yazı sayfaları bunu `react-markdown` ile gösterir. "Markdown" düğmesi ham kaynağı açar. Ham HTML gösterilmez.
- Yayınlanan, güncellenen ya da silinen yazılar blog sayfalarında, ana sayfada ve site aramasında hemen yenilenir.
- **Google girişi kurulumu (bir kez):**
  1. [Google Cloud Console](https://console.cloud.google.com/) → *Google Auth Platform*: uygulama adı ve destek e-postasıyla onay ekranını oluşturun, kitleyi **Harici (External)** seçip uygulamayı **yayına alın** (yalnızca e-posta/profil izni istendiği için Google incelemesi gerekmez).
  2. *Clients* → **Web application** türünde istemci oluşturun; *Authorized redirect URIs* alanına `https://<supabase-proje-ref>.supabase.co/auth/v1/callback` yazın.
  3. Supabase → Authentication → **Sign In / Providers** → Google: etkinleştirin, Client ID ve Client Secret'ı yapıştırın. Aynı sayfada **Email** sağlayıcısını kapatın (site e-postayla giriş kullanmıyor).
  4. Supabase → Authentication → **URL Configuration**: *Site URL* olarak canlı alan adını, *Redirect URLs* listesine `http://localhost:3000/**` ve `https://<alan-adı>/**` ekleyin.

## Mentörlük Programı

Öğrencileri mezunlar ve sektör profesyonelleriyle eşleştiren program. Tüm taraflar Google ile giriş yapar; mentörlük hesapları panel rollerinden ayrıdır (öğrenci ve mentörler yönetim paneline giremez).

| Sayfa | Kim | Ne yapılır |
| --- | --- | --- |
| `/mentorluk` | Herkes | Program tanıtımı, onaylı mentörlerin listesi (e-posta ve başvuru notu olmadan) |
| `/mentorluk/basvuru` | Öğrenci | Hedef, ilgi alanları ve isteğe bağlı mentör tercihiyle başvuru (aynı anda tek açık başvuru) |
| `/mentorluk/mentor-ol` | Mentör adayı | Unvan, kurum, konular, tanıtım, kontenjan; fotoğraf olarak Google fotoğrafı kullanılır |
| `/hesabim` | Giriş yapan herkes | Başvuru durumu ve adımları, eşleşilen mentör, geri çekme; mentör başvurusunun durumu |
| `/mentor` | Onaylı mentör | Yanıt bekleyen talepler (kabul / uygun değilim), süren mentörlükler, tamamlama, profil ve kontenjan |
| `/yonetim/mentorluk` | Yönetici, editör | Başvuruları mentöre atama (tercih, ortak konu ve boş kontenjana göre sıralı), kapatma; mentör başvurularını onaylama / pasife alma |

- **Akış:** başvuru → birim eşleştirir → mentör kabul eder (ya da reddeder, başvuru yeniden eşleştirmeye döner) → görüşmeler → tamamlandı.
- **Gizlilik:** e-posta adresleri tablolarda tutulmaz. Öğrenci ile mentör birbirinin e-postasını ancak mentör talebi kabul ettikten sonra görür; birim tüm başvuru sahiplerininkini görür. Durum geçişleri veritabanı fonksiyonlarıyla yapılır (`supabase/migrations/20261118004000_mentorluk.sql`), öğrenci ya da mentör kendi kaydını onaylayamaz.
- **Kayıt ayarı:** öğrenci ve mentörlerin giriş yapabilmesi için Supabase → Authentication → Sign In / Providers → **Allow new users to sign up** açık olmalıdır.
- **Onay metinleri** (`lib/mentorship.ts` → `CONSENT_TEXT`) taslaktır; KVKK aydınlatma metniyle birlikte gözden geçirilmelidir.

## Mezun Ağı ve Yasal Metinler

- **Mezun rehberi:** mezunlar `/mezun-agi/katil` sayfasından Google ile girip profil oluşturur; neyin görüneceğini (rehber, kurum, LinkedIn, fotoğraf) kendileri seçer ve kayıtlarını silebilir. Birim `/yonetim/mezun-agi` sayfasından onaylar. Herkese açık rehber `list_public_alumni()` ile okunur; gizlenen alanlar ve e-posta hiç dönmez. Onaylı mentör olan mezunlarda "Mentör" rozeti ve mentörlük bağlantısı görünür.
- **Staj ve iş ilanları:** birim `/yonetim/mezun-agi?sekme=ilanlar` sayfasından ekler, düzenler, gizler; son başvuru tarihi geçen ilan sitede gösterilmez.
- **Yasal metinler:** `/kvkk` (aydınlatma metni), `/gizlilik` ve `/kullanim-kosullari`; ortak bilgiler (veri sorumlusu, iletişim, güncelleme tarihi) `lib/legal.ts` içindedir. Formlardaki onay metinleri `lib/mentorship.ts` ve `lib/network.ts` içindedir. **Metinler taslaktır; yayına almadan önce hukuki olarak gözden geçirilmelidir.** Siteye yeni bir veri toplama ya da üçüncü taraf hizmet eklendiğinde bu metinler de güncellenmelidir.

## İstatistik Sözlüğü

- **Herkese açık:** `/sozluk` (arama, Türk alfabesiyle harf dizini, günün terimi) ve her terim için `/sozluk/<adres>` (tanım, örnek, ilgili terimler, katkıda bulunanlar). Terimler site aramasında da çıkar.
- **Öneri (girişsiz):** `/sozluk/oner` yeni terim, `/sozluk/oner?terim=<adres>` düzeltme önerisi içindir. Ad ve e-posta isteğe bağlıdır; ad yalnızca öneren "adım görünsün" derse ve öneri onaylanırsa terimde gösterilir.
- **Robot doğrulaması:** Cloudflare Turnstile. Öneri tablosuna dışarıdan yazma kapalıdır; öneriyi yalnızca sunucu, Turnstile doğrulaması geçtikten sonra kaydeder (ayrıca görünmez bir tuzak alan robotları eler). Anahtarlar: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ve `TURNSTILE_SECRET_KEY`. Geliştirmede anahtar yoksa Cloudflare'in test anahtarları kullanılır; **canlıda anahtar yoksa form kapalı görünür.**
- **Panel:** `/yonetim/sozluk` (yönetici, editör): önerileri düzenleyip onaylama ya da reddetme; terim ekleme, düzenleme, taslağa alma, silme.

## Duyuru Bileti

Sitenin sağ altında beliren retro "davetiye" bileti; bir etkinliğe, kayıt formuna ya da duyuruya yönlendirir. `/yonetim/bilet` (yönetici, editör) sayfasından yönetilir:

- Üst etiket, başlık, etkinlik tarihi/saati, yer, düğme yazısı, bağlantı (`https://…` ya da site içi `/…`) ve renk (krem, lacivert, açık mavi); yazarken canlı önizleme.
- Takvimdeki yaklaşan bir etkinlikten tek tıkla doldurulabilir (bitiş, etkinlik saatine ayarlanır).
- **Görünme aralığı:** başlangıç/bitiş tarihleri veritabanında uygulanır; aynı anda birden fazla bilet uygunsa en son başlayan gösterilir.
- Ziyaretçi bileti kapatırsa tarayıcısı bunu hatırlar; bilet güncellenince yeniden görünür. Bilet giriş ve başvuru formlarında ve kendi bağlantısının gittiği sayfada gösterilmez.
- Site bileti `/api/bilet` üzerinden alır (en fazla 60 sn önbellek; panelden kaydedince hemen yenilenir).

## Bakım Modu

`/yonetim/bakim` (yalnızca yönetici) sayfasından site ziyaretçilere kapatılır; başlık ve mesaj aynı sayfadan düzenlenir, canlı önizlenir.

- Bakım açıkken ziyaretçiler tüm sayfalarda `503` yanıtıyla bakım sayfasını görür, `/api/*` istekleri JSON `503` döner. Kontrol `proxy.ts` içinde yapılır (Next 16'da `middleware`'in yeni adı).
- `/giris`, `/auth/*` ve `/yonetim` her zaman açıktır. Giriş yapmış yönetici ve editörler siteyi normal görür; panelin üstünde bakımın açık olduğu hatırlatılır.
- Değişiklik ziyaretçilere **en geç 15 saniyede** yansır. Durum okunamazsa son bilinen durum korunur, hiç bilgi yoksa site açık kalır.
- Ayar `site_maintenance` tablosunda tek satır olarak tutulur.

## E-posta

`/yonetim/e-posta` (yönetici, editör) sayfasından e-posta yazılır, önizlenir, kendine denenir ve gönderilir. Tek seferde en fazla 50 alıcı; herkese ayrı e-posta gider. Aynı servis etkinlik kayıt e-postalarında da (onay, yer açıldı, hatırlatma) kullanılır; servis tanımlanınca bekleyen e-postalar ilk taramada gider.

Servis ortam değişkenleriyle seçilir (Vercel'de ve `.env.local`'da; değiştirince siteyi yeniden yayınlayın):

| Servis | Değişkenler |
| --- | --- |
| **Resend** | `RESEND_API_KEY` (gönderen alan adı Resend'de doğrulanmış olmalı) |
| **SMTP / Gmail** | `SMTP_USER`, `SMTP_PASSWORD` (Google uygulama şifresi). Başka sunucu için `SMTP_HOST` ve `SMTP_PORT` (varsayılan `smtp.gmail.com`, `465`) |
| **Meyacove** | `MEYACOVE_URL` (`https://…`), `MEYACOVE_SEND_KEY` (`mcs_…` uygulama gönderim anahtarı) |

- Mesaj, blogdaki düzenleyiciyle yazılır (bağlantı, liste, görsel); anket ya da kayıt formu için ayrıca büyük bir düğme eklenebilir. Tüm e-postaların ortak tasarımı `lib/email/layout.ts` içindedir.
- E-postaya en fazla 5 PDF (toplam 4 MB) eklenebilir. Katılım belgelerini kişiye özel göndermek için bkz. [Katılım Belgeleri](#katılım-belgeleri).
- `EMAIL_FROM` (isteğe bağlı): `Ad <adres>` biçiminde gönderen. Gmail kendi hesabının adresini, Meyacove anahtarın adresini kullanır; Meyacove'da buradan yalnızca ad alınır.
- `EMAIL_PROVIDER` (isteğe bağlı): birden çok servis tanımlıysa `resend`, `smtp` ya da `meyacove`.
- Yeni servis eklemek için `lib/email/transports.ts` içinde `EmailTransport` arayüzünü uygulayın.

## Üyelik Kartı

Topluluk üyeleri için QR kodlu dijital kart. Google ile giriş yapmak üyelik sayılmaz; kart yönetim onayından sonra açılır.

| Adres | Kim | Ne yapar |
| --- | --- | --- |
| `/uyelik` | Giriş yapan herkes | Başvuru, başvuru durumu, kart, QR'ı büyütme, kartı PNG indirme, yenileme ve kaydı silme |
| `/uye/<kod>` | Herkes | QR doğrulaması: ad, fotoğraf, üye no, görev, birim ve geçerlilik (e-posta, bölüm ve sınıf gösterilmez) |
| `/yonetim/uyeler` | Yönetici, editör | Başvuruları onaylama, reddetme, dönem yenileme, pasife alma; görev atama ve silme yalnızca yönetici |

- **Onay:** ilk onayda üye numarası verilir ve kart akademik yıl sonuna (31 Ağustos) kadar geçerli olur. Ağustostan itibaren verilen onaylar bir sonraki yılın 31 Ağustos'una kadar geçerlidir.
- **Yenileme:** süresi dolan üye bilgilerini kontrol edip yeniden başvurur; üye numarası ve QR kodu değişmez.
- **Görev ve birim:** yönetici `/yonetim/uyeler` sayfasından atar ve kartta görünür. Birimler `lib/membership.ts` içindeki `MEMBER_UNITS` listesindedir; birimi olmayan kişi "Topluluk Üyesi" olarak görünür.
- **Hesap:** üyelik Google hesabına bağlıdır; aynı Gmail ile her cihazdan görünür. `/uyelik` giriş yapılan hesabı gösterir ve hesap değiştirmeyi sağlar. Panel, aynı adla birden fazla kayıt varsa uyarır.
- **Güvenlik:** kurallar veritabanındadır (`supabase/migrations/20261118012000_uyelik_karti.sql`). Üye kendi başvurusunu onaylayamaz, geçerli kartındaki adı değiştiremez. QR kodu tahmin edilemez rastgele bir kod taşır.

## Etkinlik Görselleri

Etkinlik bilgileri (ad, tarih, saat, yer, açıklama) **Google Takvim'den** gelir ve orada düzenlenir. Panelde `/yonetim/etkinlikler` (yönetici, editör) takvimdeki her etkinliğe görsel eklenir:

- **Afiş:** etkinlik kartında (`/etkinlikler`) ve etkinlik sayfasının başında görünür; paylaşım önizlemesi (og:image) olarak da kullanılır. Kırpılmaz; boşluklar afişin bulanık hâliyle dolar.
- **Fotoğraflar:** etkinlik sayfasında galeri ve tam ekran gezinme (ok tuşları, kaydırma). Etkinlik başına en fazla 150 fotoğraf; sırası değiştirilebilir. Fotoğraflı geçmiş etkinlikler `/arsiv` sayfasında kendiliğinden listelenir.
- Görseller yüklenmeden önce **tarayıcıda küçültülür** (afiş 1600 px, fotoğraf 2000 px, WebP) ve kartlar için ayrıca küçük bir kopya (`-k` ekli) üretilir; yeniden kodlama konum (GPS) dahil EXIF bilgisini siler. Dosyalar `media` deposunda `etkinlikler/<takvim-kimliği>/` altındadır.
- Kayıtlar `event_media` (afiş + takvimdeki ad/tarihin kopyası) ve `event_photos` tablolarındadır; takvim kimliğine (UID) bağlıdır. Etkinlik takvimden silinirse görselleri arşivde kalır, panelde "Takvimden kaldırılmış" altında görünür.
- Silinen bir görsel depodan hemen kalkar; Supabase CDN'i (ücretsiz plan) önbelleği silmede temizlemediği için doğrudan bağlantısı **en geç 1 saat** daha açılabilir.
- Takvim açıklamaları sayfaya HTML olarak basılmaz; düz metne çevrilir, bağlantılar tıklanabilir kalır (takvimi düzenleyebilen birinin siteye betik eklemesini önler).

## Katılım Belgeleri

Etkinlik katılımcılarına toplu katılım belgesi üretir: `/yonetim/belgeler` (yönetici, editör). **Veritabanı kullanılmaz;** Excel dosyası, PDF üretimi ve ZIP tamamen tarayıcıda yapılır, katılımcı listesi saklanmaz. Yalnızca belgeler e-postayla gönderilirse ad, e-posta ve belge, gönderim için sunucudan ve e-posta servisinden geçer.

1. **Liste:** `.xlsx`, `.xls`, `.ods` ya da `.csv` (UTF-8 veya Türkçe Excel'in Windows-1254 kodlaması; `,` ya da `;` ayraçlı) yüklenir. Birden çok sayfa varsa sayfa seçilir. Başlık satırı, ilk/son katılımcı satırı ve ad soyad sütunu ayarlanır (başlıktan otomatik tahmin edilir); belge numarası otomatik verilir ya da bir sütundan alınır. Adı boş satırlar atlanır.
2. **Metin:** etkinlik adı, tarih, yer, üst satır, başlık ve açıklama. Metinlerde yer tutucular her katılımcı için doldurulur: `{ad}`, `{etkinlik}`, `{tarih}`, `{yer}`, `{no}`, tablodaki başlık adları (`{Bölüm}`) ya da sütun harfleri (`{C}`).
3. **Görünüm:** iki düzen (lacivert şerit, çerçeve), en fazla 3 imza (ad + unvan), belge numarası öneki ve başlangıcı. Canlı önizleme gerçek PDF'tir; katılımcılar arasında gezilebilir.
4. **İndirme:** her katılımcı için A4 yatay bir PDF (`001-ayse-yilmaz.pdf` …), hepsi `katilim-belgeleri-<etkinlik>.zip` içinde.
5. **E-posta (isteğe bağlı):** e-posta sütunu seçilir (otomatik tahmin edilir), konu ve mesaj yazılır (`{ad}` gibi yer tutucular çalışır, anket için düğme eklenebilir); herkese kendi PDF'i gider. Belgeler beşerli gruplarla gönderilir, gitmeyenler yeniden denenebilir. Gönderilenler yalnızca sayfa açıkken hatırlanır.

Şablon ayarları (katılımcılar değil) tarayıcıda hatırlanır; JSON olarak dışa/içe aktarılıp başka bilgisayarda kullanılabilir. Belgeler sitenin renkleri, logosu (`public/img/logo-lacivert.png`) ve yazı tipleriyle (Inter, Fraunces — `public/fonts/belge/`, Türkçe karakterlere küçültülmüş) üretilir. Kod: `lib/certificate/` ve `components/admin/certificate/`.

## Site Haritası ve Ziyaret İstatistikleri

**Site haritası:** `app/sitemap.ts` → `/sitemap.xml`. Sabit sayfalar, yayındaki blog yazıları, etkinlikler (takvimden kalkıp görselleri duranlar dahil), arşiv, projeler, sözlük terimleri ve dokümanlar otomatik eklenir; saatte bir yenilenir. Giriş gerektiren sayfalar haritada yoktur ve `public/robots.txt` bunların taranmasını engeller. Alan adı `lib/site.ts` içindedir (`SITE_URL`); paylaşım görsellerinin tam adresleri de buradan üretilir. Yayına çıkınca haritayı [Google Search Console](https://search.google.com/search-console)'a ekleyin.

**Ziyaret istatistikleri:** Google Analytics 4, çerez onayıyla. Ölçüm kimliği `NEXT_PUBLIC_GA_ID` ortam değişkenindedir (gizli değildir); **tanımlı değilse GA da çerez uyarısı da tamamen kapalıdır.**

1. [analytics.google.com](https://analytics.google.com)'da bir GA4 mülkü ve `ticaretistatistik.com` için bir web veri akışı oluşturun; "Ölçüm Kimliği"ni (`G-…`) kopyalayın.
2. Vercel'de ve `.env.local`'da `NEXT_PUBLIC_GA_ID=G-…` tanımlayın, yeniden derleyin.
3. Veri akışında "Geliştirilmiş ölçüm" açık kalsın: site içi sayfa geçişlerini ("tarayıcı geçmişi etkinliklerine dayalı sayfa değişiklikleri") GA kendisi ölçer.
4. Veri saklama süresini varsayılan **2 ay**da bırakın; değiştirirseniz KVKK metnindeki saklama süresini de güncelleyin.

Davranış (`lib/analytics.ts`, `components/analytics/`):

- GA, ziyaretçi çerez uyarısında **"Kabul et"** demedikçe hiç yüklenmez; onaydan önce Google'a istek gitmez. "Reddet" ve "Kabul et" eşit görünür.
- Tercih tarayıcıda (`ti-cerez-tercihi`) 6 ay saklanır, sonra yeniden sorulur. Altbilgideki **"Çerez tercihleri"** uyarıyı yeniden açar; izin geri alınınca ölçüm durur ve `_ga` çerezleri silinir.
- Reklam özellikleri ve Google sinyalleri kapalıdır. Yönetim paneli (`/yonetim`) ölçülmez ve orada çerez uyarısı gösterilmez.
- Gizlilik Politikası ve KVKK metni buna göre güncellendi (taslak — hukuki gözden geçirme gerekir).

### Instagram paylaşım görseli

Her proje sayfasında **"Instagram görseli"** düğmesi, projeyi Instagram'da paylaşmak için hazır görsel üretir (`components/projects/project-share.tsx`, çizim `lib/share-image.ts`). Herkes kullanabilir; görsel tarayıcıda canvas ile çizilir, hiçbir şey sunucuya yüklenmez.

- **Biçimler:** gönderi 1080×1350 (4:5) ve hikâye 1080×1920 (9:16; Instagram arayüzünün kapattığı üst ~250 ve alt ~330 piksel boş bırakılır). Lacivert ve açık tema.
- **İçerik:** logo, tür ve durum etiketi, kapak görseli (varsa, kapatılabilir), başlık, özet, anketlerde süre/soru/son gün, ekip (fotoğraf ya da baş harfler), proje adresi ve sayfaya giden QR kod (kapatılabilir). Uzun başlık ve özetler sığana kadar küçültülüp kısaltılır.
- **Çıktı:** PNG indirme; telefonda "Paylaş" ile doğrudan Instagram'a gönderme (Web Share); hashtag'li hazır açıklama metni; hikâyede bağlantı çıkartması için adres kopyalama.
- Kapak ve ekip fotoğrafları canvas'a çizilebilmek için CORS izni gerektirir: Supabase deposu ve site içi görseller sorunsuzdur; github.com profil fotoğrafları izinli avatars.githubusercontent.com adresinden alınır. İzni olmayan bir görsel çizilmez (kapak atlanır, kişi için baş harfler kullanılır).

## Araçlar

`/araclar` altında, tamamen tarayıcıda çalışan araçlar (veri sunucuya gönderilmez, giriş gerekmez). Menüde **Kaynaklar → İstatistik Araçları** ve **QR Kod Oluşturucu**.

| Araç | Yol | Ne yapar |
|---|---|---|
| Tanımlayıcı istatistik | `/araclar/tanimlayici-istatistik` | Yapıştırılan veriden ortalama, medyan, mod, varyans, s, çeyrekler, çarpıklık, basıklık, %95 güven aralığı, aykırı değerler (Tukey); histogram + kutu grafiği, frekans tablosu, Excel'e kopyalama |
| Normal dağılım | `/araclar/normal-dagilim` | Olasılık (P(X < a), P(a < X < b) …) ve ters hesap (yüzdelik, ortadaki alan); taralı çan eğrisi |
| z ve t testi | `/araclar/z-ve-t-testi` | Tek örneklem ortalama testi (σ biliniyorsa z, bilinmiyorsa t); özet değer ya da ham veri; p, kritik değer, güven aralığı, Cohen d, yorum |
| QR kod oluşturucu | `/araclar/qr-kod-olusturucu` | Bağlantı, metin, Wi‑Fi, kişi kartı; logo, renk, PNG/SVG |

- **Hesaplar** `lib/stats/` içindedir (bağımlılık yok). Normal dağılım R'ın `pnorm`'u ile aynı yöntemle (Cody), t dağılımı eksik beta fonksiyonuyla hesaplanır; SciPy'ye karşı sınanmıştır (normalde göreli hata ~1e-15, t'de ~1e-10). Çeyrekler Excel `QUARTILE.INC` / R tip 7 yöntemiyle.
- **Veri okuma:** boşluk, satır sonu, sekme (Excel sütunu), noktalı virgül ya da virgülle ayrılmış sayılar. Virgül otomatik olarak ondalık ("3,5") ya da ayırıcı ("4, 8, 15") sayılır; araçta elle de seçilebilir. Sayı kutuları "3,5" ve "3.5" ikisini de kabul eder.
- **Arayüz parçaları:** `components/tools/` (ortak alanlar `tool-parts.tsx`, grafikler `charts.tsx`).

## Tasarım Sistemi

Kurumsal kimliğin ana rengi logo laciverti **`#1F274B`**'dir. Renkler `app/globals.css` içinde CSS değişkeni olarak, `tailwind.config.ts` içinde Tailwind sınıfı olarak tanımlıdır:

| Sınıf | Light | Dark | Kullanım |
| --- | --- | --- | --- |
| `brand-accent` | `#1F274B` lacivert | `#94A6F0` açık lacivert | Butonlar, linkler, vurgular, odak halkası |
| `brand-accent-foreground` | beyaz | `#1F274B` | `bg-brand-accent` üzerindeki metin |
| `brand-ink` | `#1F274B` | `#F3F4FA` | Başlıklar |
| `brand-navy` | `#1F274B` | `#1F274B` | Temadan bağımsız lacivert yüzeyler (ör. "Aramıza katıl" bandı) |
| `brand-mid` / `brand-tint` / `brand-light` | `#364BA1` / `#94A6F0` / `#E1E6FA` | | Ara tonlar, ışımalar, yumuşak zeminler |

- Lacivert koyu zeminde görünmediği için dark modda vurgu rengi aynı tonun açık hâline (`#94A6F0`) geçer. Vurgulu bir zeminin üzerine metin yazarken her zaman `text-brand-accent-foreground` kullanın.
- **Logo:** `public/img/logo-lacivert.png` (light) ve `public/img/logo-beyaz.png` (dark) şeffaf zeminlidir; resmi orijinaller `public/img/brand/logo-lacivert-orijinal.jpg` ve `logo-beyaz-orijinal.jpg`.
- **İkon:** Logodaki işaretten (sağ alt çeyreği kesik disk + 5 düğümlü yükselen çizgi) türetilmiştir. Ana çizim `public/img/brand/icon-app.svg`; sekme ikonu küçük boyutlarda okunsun diye daha kalın çizilmiş `public/img/icon.svg` ve `public/favicon.ico` (16/32/48). Apple ana ekran ikonu `public/img/apple-touch-icon.png`, Android/PWA ikonları `public/img/icon-192.png` ve `public/img/brand/icon-512.png`.
- Ortak arayüz bileşenleri `components/ui/` altındadır (`SpotlightCard`, `Marquee`, `NumberTicker`, `Reveal`, `SectionHeading`).

## Katkıda Bulunma Rehberi

Yazı yazmak veya kod katkısında bulunmak için PR'lar, issue'lar ve tartışmalar her zaman açıktır. Repoyu "fork"layıp kendi değişikliklerinizi ana dala (main) PR olarak gönderebilirsiniz.

## Lisans

Bu proje `GPL-3.0` lisansı ile lisanslanmıştır. Detaylar için `LICENSE` dosyasına bakınız.
