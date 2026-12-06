import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description: "Sitede hangi bilgilerin toplandığı, çerezler, kimlerin neyi görebildiği ve verilerini nasıl silebileceğin.",
};

const sections: LegalSection[] = [
  {
    id: "kisaca",
    title: "Kısaca",
    content: (
      <ul>
        <li>Sitede reklam ya da takip aracı kullanmıyoruz; verilerini satmıyor, reklam amacıyla kimseyle paylaşmıyoruz.</li>
        <li>
          Ziyaret istatistikleri için Google Analytics&apos;i yalnızca çerez uyarısında izin verirsen kullanırız; tercihini dilediğin zaman
          değiştirebilirsin.
        </li>
        <li>Zorunlu çerezler yalnızca giriş yaptığında, oturumunu sürdürmek için kullanılır.</li>
        <li>E-posta adresin hiçbir herkese açık listede yer almaz; mentörlükte yalnızca eşleşme kabul edildikten sonra eşleştiğin kişiye gösterilir.</li>
        <li>Mentör ve mezun profillerinde neyin görüneceğini sen seçersin ve dilediğin zaman değiştirebilir ya da silebilirsin.</li>
      </ul>
    ),
  },
  {
    id: "toplanan-bilgiler",
    title: "Hangi bilgileri topluyoruz?",
    content: (
      <>
        <p>Siteyi giriş yapmadan gezebilirsin; bu durumda senden hiçbir bilgi istemeyiz. Giriş yaptığında ve formları doldurduğunda şu bilgiler işlenir:</p>
        <ul>
          <li>Google hesabından: ad soyad, e-posta adresi ve profil fotoğrafı,</li>
          <li>mentörlük başvurusu, mentör başvurusu, mezun profili, üyelik ya da etkinlik kayıt formlarına senin yazdığın bilgiler,</li>
          <li>başvurularının durumu ve tarihleri gibi hizmetin işleyişi için gereken kayıtlar.</li>
        </ul>
        <p>
          Sözlüğe terim önermek için giriş yapman gerekmez; ad ve e-posta isteğe bağlıdır. Adın yalnızca “adım görünsün” seçeneğini işaretlersen ve önerin
          onaylanırsa terimde gösterilir; e-postan yalnızca {LEGAL.shortName} yönetimine görünür.
        </p>
        <p>
          Herkese açık etkinliklere giriş yapmadan da kaydolabilirsin; bu durumda adını, e-postanı ve form cevaplarını yalnızca o etkinlik için alırız.
          Giriş kartın ve iptal bağlantın bu e-postaya gönderilir.
        </p>
        <p>
          Hangi verilerin hangi hukuki sebeple işlendiğinin ayrıntılı açıklaması <Link href="/kvkk">KVKK Aydınlatma Metni</Link>&apos;nde yer alır.
        </p>
      </>
    ),
  },
  {
    id: "cerezler",
    title: "Çerezler ve tarayıcı depolama",
    content: (
      <>
        <p>Sitede şu çerezler ve tarayıcı depolama kullanılır:</p>
        <div className="not-prose overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm [&_td]:align-top [&_td]:break-words max-sm:[&_td]:px-3 max-sm:[&_th]:px-3">
            <thead className="bg-muted/60 text-foreground">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Ne?</th>
                <th className="px-4 py-2.5 font-semibold">Neden?</th>
                <th className="px-4 py-2.5 font-semibold">Ne zaman?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted-foreground">
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-foreground">sb-…-auth-token</td>
                <td className="px-4 py-2.5">Oturumunu güvenli şekilde sürdürmek (zorunlu çerez)</td>
                <td className="px-4 py-2.5">Yalnızca giriş yaptığında; çıkış yapınca silinir</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-foreground">theme</td>
                <td className="px-4 py-2.5">Açık / koyu tema tercihini hatırlamak (tarayıcının yerel deposu, sunucuya gönderilmez)</td>
                <td className="px-4 py-2.5">Temayı değiştirdiğinde</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-foreground">ti-cerez-tercihi</td>
                <td className="px-4 py-2.5">Çerez uyarısındaki seçimini hatırlamak (tarayıcının yerel deposu, sunucuya gönderilmez)</td>
                <td className="px-4 py-2.5">Seçim yaptığında; 6 ay sonra yeniden sorulur</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-foreground">_ga, _ga_…</td>
                <td className="px-4 py-2.5">
                  Google Analytics: ziyaretleri birbirinden ayırarak hangi sayfaların ne kadar ziyaret edildiğini ölçmek (analitik çerez, izne bağlı)
                </td>
                <td className="px-4 py-2.5">Yalnızca &quot;Kabul et&quot; dediğinde; en fazla 2 yıl, izni geri alınca silinir</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Analitik çerezler yalnızca çerez uyarısında &quot;Kabul et&quot; dersen kullanılır; reddetmen sitenin kullanımını hiçbir şekilde
          etkilemez. Reklam ya da sosyal medya takip çerezi kullanılmaz. Tercihini sayfanın en altındaki &quot;Çerez tercihleri&quot; bağlantısıyla
          dilediğin zaman değiştirebilirsin; izni geri aldığında Google Analytics çerezleri silinir. Zorunlu çerezleri tarayıcı ayarlarından
          silebilirsin, ancak bu durumda giriş yapamazsın.
        </p>
      </>
    ),
  },
  {
    id: "kim-gorur",
    title: "Bilgilerini kimler görebilir?",
    content: (
      <div className="not-prose overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-sm [&_td]:align-top [&_td]:break-words max-sm:[&_td]:px-3 max-sm:[&_th]:px-3">
          <thead className="bg-muted/60 text-foreground">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Kim?</th>
              <th className="px-4 py-2.5 font-semibold">Neyi görür?</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-muted-foreground">
            <tr>
              <td className="px-4 py-2.5 font-medium text-foreground">Herkes</td>
              <td className="px-4 py-2.5">Onaylanmış mentör ve mezun profillerinin, sahibinin yayımlanmasını seçtiği alanları; blog ve proje sayfalarındaki yazar ve ekip bilgileri</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-medium text-foreground">Eşleştiğin kişi</td>
              <td className="px-4 py-2.5">
                Mentör, kendisine atanan öğrencinin başvuru bilgilerini görür. E-posta adresleri yalnızca mentör talebi kabul ettikten sonra iki tarafa da
                gösterilir.
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-medium text-foreground">Etkinlik kapısındaki görevliler</td>
              <td className="px-4 py-2.5">Girişte yalnızca ad soyadını ve kayıt durumunu (e-posta, telefon ve form cevapların gösterilmez)</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-medium text-foreground">{LEGAL.shortName} yönetimi</td>
              <td className="px-4 py-2.5">Başvuruları değerlendirmek ve eşleştirme yapmak için başvuru bilgilerini ve e-posta adresini (yalnızca görevli yönetim kurulu üyeleri)</td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 font-medium text-foreground">Hizmet sağlayıcılar</td>
              <td className="px-4 py-2.5">Siteyi çalıştırmak için gereken altyapı hizmetleri (aşağıda); verileri bu hizmetlerin kendi koşulları ve gizlilik politikaları çerçevesinde işlerler</td>
            </tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "ucuncu-taraflar",
    title: "Üçüncü taraf hizmetler",
    content: (
      <>
        <ul>
          <li>
            <strong>Supabase</strong> — veritabanı, giriş ve dosya depolama (sunucular Avrupa Birliği&apos;nde, Frankfurt).
          </li>
          <li>
            <strong>Vercel</strong> — sitenin barındırılması; ziyaretlerde teknik sunucu kayıtları tutar.
          </li>
          <li>
            <strong>Google</strong> — Google ile giriş. Etkinlik takvimi Google Takvim&apos;den sunucu tarafında okunur; bu sırada ziyaretçi bilgisi
            gönderilmez.
          </li>
          <li>
            <strong>Google Analytics</strong> — yalnızca çerez uyarısında izin verirsen yüklenir. Ziyaret edilen sayfaları, siteye nereden
            gelindiğini, cihaz ve tarayıcı türünü ve yaklaşık konumu (ülke, şehir) ölçer. Reklam özellikleri ve Google sinyalleri kapalıdır;
            Google Analytics IP adreslerini saklamaz. Veriler Google&apos;ın gizlilik politikasına tabidir.
          </li>
          <li>
            <strong>Cloudflare Turnstile</strong> — sözlük öneri formunda ve girişsiz etkinlik kaydında robot doğrulaması. Yalnızca bu formların bulunduğu sayfalarda yüklenir; doğrulama için
            tarayıcı ve cihaz sinyallerini işler ve Cloudflare&apos;in gizlilik politikasına tabidir.
          </li>
          <li>
            <strong>YouTube</strong> — sitedeki videolar YouTube&apos;un gizlilik geliştirilmiş modu (youtube-nocookie.com) ile gösterilir. Video
            küçük resimleri YouTube sunucularından yüklenir; bir videoyu oynattığında YouTube kendi gizlilik politikasına göre veri işleyebilir.
          </li>
        </ul>
        <p>
          Sitede LinkedIn, GitHub, Instagram, Google Forms ve Google Haritalar gibi dış sitelere bağlantılar bulunur. Bu sitelere geçtiğinde onların kendi
          gizlilik politikaları geçerlidir.
        </p>
      </>
    ),
  },
  {
    id: "guvenlik",
    title: "Güvenlik",
    content: (
      <ul>
        <li>Sitenin tüm trafiği HTTPS ile şifrelenir; giriş şifresizdir ve Google hesabınla yapılır, sitede şifre saklanmaz.</li>
        <li>
          Veritabanında satır düzeyinde erişim kuralları uygulanır: herkes yalnızca görmeye yetkili olduğu kayıtları görebilir (örneğin bir öğrenci başka
          birinin başvurusunu göremez).
        </li>
        <li>E-posta adresleri herkese açık listelerde tutulmaz; yalnızca yetkili tarafa, gerektiği anda gösterilir.</li>
        <li>Yönetim paneline yalnızca yönetici tarafından rol verilmiş kişiler girebilir.</li>
      </ul>
    ),
  },
  {
    id: "silme",
    title: "Verilerini nasıl silebilirsin?",
    content: (
      <>
        <ul>
          <li>
            <Link href="/mezun-agi/katil">Mezun profilini</Link> dilediğin an düzenleyebilir, rehberden gizleyebilir ya da tamamen silebilirsin.
          </li>
          <li>Mentörlük başvurunu, eşleşme kabul edilmeden önce <Link href="/hesabim">Hesabım</Link> sayfasından geri çekebilirsin.</li>
          <li>
            Etkinlik kaydını, etkinlik başlayana kadar kayıt sayfasından, <Link href="/hesabim">Hesabım</Link>&apos;dan ya da kayıt e-postasındaki
            bağlantıdan iptal edebilirsin.
          </li>
          <li>Mentör profilini mentör panelinden düzenleyebilir ya da listede görünmeyi kapatabilirsin.</li>
          <li>
            Hesabının ve ona bağlı tüm kayıtlarının silinmesi için <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> adresine, sitede kullandığın
            e-posta adresinden yazman yeterli.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "degisiklikler",
    title: "Değişiklikler",
    content: (
      <p>
        Bu politikayı sitedeki hizmetler değiştikçe güncelleyebiliriz. Güncel metin her zaman bu sayfadadır; sayfanın başındaki “Son güncelleme” tarihi
        en son değişikliği gösterir. Önemli değişiklikleri sitede ayrıca duyururuz.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      current="/gizlilik"
      eyebrow="Gizlilik"
      title="Gizlilik Politikası"
      intro="Sitede hangi bilgilerin toplandığını, kimlerin neyi görebildiğini ve bilgilerini nasıl kontrol edebileceğini sade bir dille anlatıyoruz."
      sections={sections}
    />
  );
}
