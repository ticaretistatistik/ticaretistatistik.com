import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni",
  description: "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında kişisel verilerinin nasıl işlendiğine dair aydınlatma metni.",
};

const sections: LegalSection[] = [
  {
    id: "veri-sorumlusu",
    title: "Veri sorumlusu",
    content: (
      <>
        <p>
          Bu aydınlatma metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu&apos;nun (“KVKK”) 10. maddesi uyarınca, {LEGAL.site} adresindeki internet
          sitesi ve bu sitedeki hesap, mentörlük ve mezun ağı hizmetleri kapsamında kişisel verilerinin nasıl işlendiği konusunda seni bilgilendirmek
          için hazırlanmıştır.
        </p>
        <ul>
          <li>
            <strong>Veri sorumlusu:</strong> {LEGAL.controller} (“{LEGAL.shortName}”)
          </li>
          <li>
            <strong>Adres:</strong> {LEGAL.address}
          </li>
          <li>
            <strong>E-posta:</strong> <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "islenen-veriler",
    title: "Hangi kişisel verilerin işleniyor?",
    content: (
      <>
        <p>Hangi verilerinin işlendiği, sitedeki hangi hizmetleri kullandığına göre değişir:</p>
        <ul>
          <li>
            <strong>Herkes (giriş yapmadan):</strong> siteyi ziyaret ettiğinde barındırma hizmeti sağlayıcısının sunucuları teknik kayıt tutar (IP adresi,
            tarayıcı ve cihaz bilgisi, ziyaret edilen sayfa, tarih ve saat). Çerez uyarısında izin verirsen, Google Analytics aracılığıyla ziyaret
            istatistikleri de işlenir: çerez kimliği, ziyaret edilen sayfalar, yönlendiren site, cihaz ve tarayıcı türü, yaklaşık konum (ülke, şehir).
            Reklam ya da takip aracı kullanılmaz.
          </li>
          <li>
            <strong>Google ile giriş yapanlar:</strong> Google hesabından gelen ad soyad, e-posta adresi ve profil fotoğrafı; hesabın oluşturulma ve
            son giriş zamanı; oturumu sürdürmek için kullanılan oturum bilgileri.
          </li>
          <li>
            <strong>Mentörlük başvurusu yapan öğrenciler:</strong> bölüm/program, sınıf, ilgilendiğin konular, hedef açıklaman, görüşme tercihin,
            isteğe bağlı LinkedIn adresin ve mentör tercihin; başvurunun ve eşleşmenin durumu ile tarihleri.
          </li>
          <li>
            <strong>Mentörler:</strong> unvan, kurum, sektör, mezuniyet bilgisi, tanıtım yazısı, destek verebildiğin konular, kontenjan, görüşme
            tercihi, LinkedIn adresi, başvuru notu (yalnızca {LEGAL.shortName} yönetimi görür) ve başvurunun değerlendirme sonucu.
          </li>
          <li>
            <strong>Mezun rehberine katılanlar:</strong> mezuniyet yılı ve derecesi, görev, kurum, sektör, şehir, LinkedIn adresi ve hangi bilgilerinin
            görüneceğine dair tercihlerin.
          </li>
          <li>
            <strong>Topluluğa üye olanlar:</strong> ad soyad, bölüm/program, sınıf, Google profil fotoğrafı, üye numarası, topluluktaki görev ve birim,
            kartın geçerlilik tarihi ve başvurunun değerlendirme sonucu.
          </li>
          <li>
            <strong>Etkinliklere kaydolanlar:</strong> ad soyad, e-posta, bölüm veya kurum, sınıf, isteğe bağlı telefon, etkinliğe özel soruların
            cevapları, kayıt ve yedek liste durumu, kayıt ve giriş saatleri. Giriş yapmadan kaydolursan robot doğrulaması sırasında Cloudflare Turnstile,
            tarayıcı ve cihaz sinyallerini işler.
          </li>
          <li>
            <strong>Sözlüğe terim önerenler (giriş gerekmez):</strong> önerinin içeriği; isteğe bağlı olarak adın (yalnızca “adım görünsün” seçeneğini
            işaretlersen terimde yayımlanır) ve e-posta adresin (yalnızca {LEGAL.shortName} yönetimi görür). Robot doğrulaması sırasında Cloudflare
            Turnstile, tarayıcı ve cihaz sinyallerini işler.
          </li>
          <li>
            <strong>Yönetim paneli kullanıcıları:</strong> panel rolü ile hazırladığın içerikler (blog yazıları, projeler) ve bu içeriklerin kim
            tarafından oluşturulduğu bilgisi.
          </li>
          <li>
            <strong>Blog yazarları ve proje ekipleri:</strong> sitede adının yanında gösterilen ad, unvan, fotoğraf ve bağlantı.
          </li>
        </ul>
        <p>
          Özel nitelikli kişisel veri (sağlık, din, siyasi görüş vb.) talep edilmez. Lütfen hedef, tanıtım ya da not gibi serbest metin alanlarına bu tür
          bilgiler yazma.
        </p>
      </>
    ),
  },
  {
    id: "amaclar",
    title: "Hangi amaçlarla işleniyor?",
    content: (
      <ul>
        <li>Google hesabınla kimliğinin doğrulanması, hesabının oluşturulması ve oturumunun sürdürülmesi,</li>
        <li>
          mentörlük programının yürütülmesi: başvuruların değerlendirilmesi, öğrencilerle mentörlerin eşleştirilmesi ve eşleşme kabul edildiğinde
          tarafların birbirine ulaşabilmesi,
        </li>
        <li>mezun rehberinin oluşturulması ve onaylanan profillerin, senin seçtiğin alanlarla sitede yayımlanması,</li>
        <li>mentör listesinde onaylı mentör profillerinin yayımlanması,</li>
        <li>topluluk üyeliğinin yürütülmesi, dijital üyelik kartının oluşturulması ve kartın QR koduyla doğrulanması,</li>
        <li>
          etkinlik kayıtlarının alınması, kontenjan ve yedek listenin yönetilmesi, kapıda giriş kartıyla giriş kontrolü, katılım belgelerinin
          hazırlanması ve etkinlikle ilgili bilgilendirme e-postalarının (kayıt onayı, yer açıldı, hatırlatma) gönderilmesi,
        </li>
        <li>yönetim panelinin işletilmesi ve sitedeki içeriklerin (blog, projeler) yazarlarıyla birlikte yayımlanması,</li>
        <li>izin vermen hâlinde, sitenin nasıl kullanıldığının ölçülmesi ve içeriklerin buna göre geliştirilmesi (ziyaret istatistikleri),</li>
        <li>bilgi güvenliğinin sağlanması, yetkisiz erişimin ve kötüye kullanımın önlenmesi,</li>
        <li>talep, soru ve başvurularının yanıtlanması ile yetkili kurumların hukuka uygun taleplerinin karşılanması.</li>
      </ul>
    ),
  },
  {
    id: "hukuki-sebepler",
    title: "Hukuki sebepler",
    content: (
      <>
        <p>Kişisel verilerin KVKK&apos;nın 5. maddesinde sayılan şu hukuki sebeplere dayanılarak işlenir:</p>
        <ul>
          <li>
            <strong>Bir sözleşmenin kurulması veya ifası (md. 5/2-c):</strong> hesabının oluşturulması, mentörlük ve mezun ağı başvurularının işleme
            alınması, eşleştirmenin yapılması, etkinlik kaydının alınması gibi senin talep ettiğin hizmetlerin sunulması.
          </li>
          <li>
            <strong>Meşru menfaat (md. 5/2-f):</strong> bilgi güvenliği, kötüye kullanımın önlenmesi ve teknik sunucu kayıtları; temel hak ve
            özgürlüklerine zarar vermemek kaydıyla.
          </li>
          <li>
            <strong>Hukuki yükümlülük (md. 5/2-ç):</strong> yetkili kurum ve kuruluşların mevzuattan doğan talepleri.
          </li>
          <li>
            <strong>Açık rıza (md. 5/1):</strong> mentör ve mezun profillerinin sitede herkese açık yayımlanması, analitik çerezlerin kullanılması
            ile kişisel verilerin aşağıda açıklanan şekilde yurt dışına aktarılması. Açık rızanı ilgili formlardaki onay kutusuyla ya da çerez
            uyarısındaki &quot;Kabul et&quot; düğmesiyle verirsin ve dilediğin zaman geri alabilirsin (çerezler için sayfanın en altındaki
            &quot;Çerez tercihleri&quot; bağlantısı).
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "aktarim",
    title: "Kişisel veriler kimlere aktarılıyor?",
    content: (
      <>
        <p>
          <strong>Yurt içinde:</strong>
        </p>
        <ul>
          <li>
            {LEGAL.shortName} yönetim kurulu ve ilgili birim üyeleri, yalnızca görevleri kapsamında ve gerektiği kadar (ör. mentörlük eşleştirmesi,
            mezun başvurularının onayı),
          </li>
          <li>
            mentörlük programında eşleştiğin kişi: mentör, kendisine atanan başvurunun bilgilerini görür; e-posta adresler ise yalnızca mentör talebi
            kabul ettikten sonra iki tarafa gösterilir,
          </li>
          <li>sitenin herkese açık bölümleri: yalnızca yayımlanmasına onay verdiğin mentör ve mezun profili bilgileri (e-posta adresin hiçbir zaman yayımlanmaz),</li>
          <li>üyelik kartındaki QR kodu okutan kişi: yalnızca ad soyadın, fotoğrafın, üye numaran, topluluktaki görev ve birimin ve kartının geçerlilik durumu,</li>
          <li>
            etkinlik giriş kartındaki QR kodu okutan kişi ve kapıdaki yoklama görevlileri: yalnızca ad soyadın, etkinlik bilgisi ve kayıt durumun
            (e-posta, telefon ve form cevapların gösterilmez),
          </li>
          <li>hukuken yetkili kamu kurum ve kuruluşları, talep etmeleri hâlinde.</li>
        </ul>
        <p>
          <strong>Yurt dışında (KVKK md. 9):</strong> site, kişisel verilerin sunucuları yurt dışında bulunan hizmet sağlayıcılar aracılığıyla işlenmesini
          gerektirir:
        </p>
        <ul>
          <li>
            <strong>Supabase</strong> — veritabanı, kimlik doğrulama ve dosya depolama; veriler Avrupa Birliği&apos;nde (Frankfurt, Almanya) bulunan
            sunucularda saklanır.
          </li>
          <li>
            <strong>Vercel Inc. (ABD)</strong> — sitenin barındırılması ve teknik sunucu kayıtları.
          </li>
          <li>
            <strong>Cloudflare, Inc. (ABD)</strong> — sözlük öneri formunda ve girişsiz etkinlik kaydında robot doğrulaması (Turnstile).
          </li>
          <li>
            <strong>Google LLC (ABD)</strong> — Google ile giriş (kimlik doğrulama) ve, izin vermen hâlinde, Google Analytics ile ziyaret
            istatistikleri. Site içindeki YouTube videoları oynatıldığında YouTube da kendi politikasına göre veri işleyebilir.
          </li>
        </ul>
        <p>Yurt dışına aktarım, KVKK&apos;nın 9. maddesinde öngörülen güvencelere ya da açık rızana dayanılarak yapılır.</p>
      </>
    ),
  },
  {
    id: "toplama-yontemi",
    title: "Kişisel veriler nasıl toplanıyor?",
    content: (
      <p>
        Kişisel verilerin elektronik ortamda; Google ile giriş yaptığında Google hesabından, sitedeki başvuru ve profil formlarını doldurduğunda doğrudan
        senden ve siteyi kullandığın sırada oturum çerezleri, sunucu kayıtları ve (izin vermen hâlinde) analitik çerezler gibi otomatik yollarla
        toplanır.
      </p>
    ),
  },
  {
    id: "saklama",
    title: "Ne kadar süre saklanıyor?",
    content: (
      <>
        <p>
          Kişisel verilerin, işlendikleri amaç için gereken süre boyunca saklanır. Hesabın silindiğinde profilin ile hesabına bağlı mentörlük başvuruları,
          mentör, mezun ve etkinlik kayıtların veritabanından silinir. Yazdığın blog yazıları ve projeler sitede kalabilir; bu içeriklerde yalnızca “oluşturan”
          bilgisi kaldırılır.
        </p>
        <p>
          Mezun ve üyelik kaydını dilediğin an ilgili sayfadan silebilir, mentörlük başvurunu eşleşme kabul edilmeden önce geri çekebilirsin. Etkinlik
          kaydını etkinlik başlayana kadar kayıt sayfasından, Hesabım&apos;dan ya da kayıt e-postasındaki bağlantıdan iptal edebilirsin; iptal edilen
          ya da geçmiş etkinliklere ait kayıtların silinmesini {LEGAL.shortName} yönetiminden isteyebilirsin. Teknik sunucu
          kayıtları, barındırma hizmeti sağlayıcısının belirlediği süre boyunca tutulur. Google Analytics&apos;te ziyaretlere ait ayrıntılı veriler 2
          ay sonra otomatik olarak silinir; raporlarda yalnızca toplu sayılar kalır.
        </p>
      </>
    ),
  },
  {
    id: "haklar",
    title: "KVKK kapsamındaki hakların",
    content: (
      <>
        <p>KVKK&apos;nın 11. maddesi uyarınca {LEGAL.shortName}&apos;na başvurarak:</p>
        <ul>
          <li>kişisel verilerinin işlenip işlenmediğini öğrenme,</li>
          <li>işlenmişse buna ilişkin bilgi talep etme,</li>
          <li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
          <li>eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
          <li>KVKK&apos;nın 7. maddesindeki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,</li>
          <li>düzeltme, silme ve yok etme işlemlerinin, verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
          <li>münhasıran otomatik sistemlerle analiz edilmesi sonucunda aleyhine bir sonuç çıkmasına itiraz etme,</li>
          <li>kanuna aykırı işlenmesi sebebiyle zarara uğraman hâlinde zararın giderilmesini talep etme</li>
        </ul>
        <p>haklarına sahipsin.</p>
      </>
    ),
  },
  {
    id: "basvuru",
    title: "Nasıl başvurabilirsin?",
    content: (
      <>
        <p>
          Haklarına ilişkin taleplerini, kimliğini doğrulayabilmemiz için sitede kullandığın e-posta adresinden <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>{" "}
          adresine yazarak ya da {LEGAL.address} adresine yazılı olarak iletebilirsin. Başvurun, talebin niteliğine göre en geç 30 gün içinde ücretsiz
          olarak sonuçlandırılır.
        </p>
        <p>
          Bazı işlemleri kendin de yapabilirsin: <Link href="/hesabim">Hesabım</Link> sayfasından başvurularını takip edebilir, mentörlük başvurunu geri
          çekebilir, <Link href="/mezun-agi/katil">mezun profilini</Link> düzenleyebilir ya da silebilirsin. Çerezler ve üçüncü taraf hizmetler hakkında
          ayrıntılar için <Link href="/gizlilik">Gizlilik Politikası</Link>&apos;na bakabilirsin.
        </p>
      </>
    ),
  },
];

export default function KvkkPage() {
  return (
    <LegalPage
      current="/kvkk"
      eyebrow="Kişisel verilerin korunması"
      title="KVKK Aydınlatma Metni"
      intro="Sitedeki hesap, mentörlük ve mezun ağı hizmetlerinde hangi kişisel verilerinin, hangi amaçla ve kimlerle paylaşılarak işlendiğini burada bulabilirsin."
      sections={sections}
    />
  );
}
