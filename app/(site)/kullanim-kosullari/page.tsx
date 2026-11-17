import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Kullanım Koşulları",
  description: "Sitenin, hesapların, mentörlük programının ve mezun rehberinin kullanım koşulları.",
};

const sections: LegalSection[] = [
  {
    id: "kapsam",
    title: "Kapsam",
    content: (
      <p>
        Bu koşullar, {LEGAL.controller} (“{LEGAL.shortName}”) tarafından işletilen {LEGAL.site} sitesinin ve sitedeki hesap, mentörlük, mezun rehberi ve
        yönetim paneli hizmetlerinin kullanımını düzenler. Siteyi kullanarak ya da giriş yaparak bu koşulları kabul etmiş olursun. Kişisel verilerinin
        işlenmesi ayrıca <Link href="/kvkk">KVKK Aydınlatma Metni</Link> ve <Link href="/gizlilik">Gizlilik Politikası</Link>&apos;nda anlatılır.
      </p>
    ),
  },
  {
    id: "hesaplar",
    title: "Hesaplar",
    content: (
      <ul>
        <li>Giriş Google hesabınla yapılır; hesabının güvenliğinden sen sorumlusun.</li>
        <li>Formlara doğru ve güncel bilgi girmelisin. Başkası adına hesap açamaz, başvuru yapamaz ya da başkasının kimliğine bürünemezsin.</li>
        <li>
          Yönetim paneline erişim yalnızca {LEGAL.shortName} yöneticilerinin verdiği rollerle mümkündür. Panel yetkini yalnızca görevin kapsamında
          kullanmalısın.
        </li>
        <li>
          Bu koşullara aykırı kullanım hâlinde {LEGAL.shortName}, ilgili içeriği kaldırabilir, başvuruyu kapatabilir ya da hesabı askıya alabilir veya
          silebilir.
        </li>
      </ul>
    ),
  },
  {
    id: "mentorluk",
    title: "Mentörlük programı",
    content: (
      <>
        <ul>
          <li>
            Program gönüllülük esasına dayanır. {LEGAL.shortName}, başvuruları değerlendirip uygun gördüğü eşleştirmeleri yapar; her başvurunun
            eşleştirileceğini ya da programın belirli bir sonuç (staj, iş, kabul vb.) doğuracağını garanti etmez.
          </li>
          <li>
            Mentörlerin paylaştıkları görüş ve tavsiyeler kişiseldir; profesyonel danışmanlık yerine geçmez ve {LEGAL.shortName}&apos;nun görüşünü
            yansıtmaz.
          </li>
          <li>
            Görüşmelerde karşılıklı saygı esastır. Taciz, ayrımcılık, baskı ya da uygunsuz davranış kabul edilmez. Mentörlük karşılığında ücret ya da
            başka bir menfaat talep edilmemelidir.
          </li>
          <li>
            Eşleştiğin kişinin iletişim bilgilerini yalnızca mentörlük amacıyla kullanabilir, üçüncü kişilerle paylaşamazsın. Görüşmelerde öğrendiğin
            kişisel bilgilerin gizliliğine özen göstermelisin.
          </li>
          <li>
            Bir sorun yaşarsan <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> adresine bildir. {LEGAL.shortName}, kurallara aykırılık hâlinde
            eşleşmeyi sonlandırabilir ve ilgili kişiyi programdan çıkarabilir.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "mezun-rehberi",
    title: "Mezun rehberi ve mentör listesi",
    content: (
      <ul>
        <li>Rehberde ve mentör listesinde yalnızca sahibinin onay verdiği bilgiler yayımlanır; profillerin {LEGAL.shortName} onayından sonra görünür.</li>
        <li>
          Rehberdeki bilgileri toplu olarak kopyalamak, otomatik araçlarla taramak ya da istenmeyen ileti, reklam veya pazarlama amacıyla kullanmak
          yasaktır.
        </li>
        <li>Profilindeki bilgilerin doğruluğundan sen sorumlusun; dilediğin zaman düzenleyebilir ya da silebilirsin.</li>
      </ul>
    ),
  },
  {
    id: "icerik",
    title: "İçerik ve fikri haklar",
    content: (
      <>
        <p>
          Sitedeki yazılar, görseller, logolar ve diğer içeriklerin hakları {LEGAL.shortName}&apos;na ve ilgili yazarlara aittir. Kaynak göstermeden ya da
          izin almadan çoğaltılamaz, ticari amaçla kullanılamaz. Marka kullanımına ilişkin kurallar{" "}
          <Link href="/marka-kimligi">Marka Kimliği</Link> sayfasındadır.
        </p>
        <p>
          Sitenin kaynak kodu açık kaynaktır ve depodaki lisans dosyasında belirtilen GNU Genel Kamu Lisansı (GPL-3.0) koşullarıyla kullanılabilir.
        </p>
        <p>
          Yönetim panelinden içerik yayımlayanlar, içeriğin kendilerine ait olduğunu ya da yayımlama hakkına sahip olduklarını kabul eder. {LEGAL.shortName}
          , bu koşullara ya da hukuka aykırı içerikleri yayından kaldırabilir.
        </p>
      </>
    ),
  },
  {
    id: "yasakli-kullanim",
    title: "Yasaklı kullanımlar",
    content: (
      <ul>
        <li>Siteye, hesaplara ya da yetkin olmayan verilere yetkisiz erişim sağlamaya çalışmak,</li>
        <li>siteyi aşırı yükleyecek ya da çalışmasını bozacak işlemler yapmak, zararlı yazılım yaymak,</li>
        <li>hukuka, genel ahlaka ya da başkalarının haklarına aykırı içerik paylaşmak,</li>
        <li>başkalarının kişisel verilerini izinsiz toplamak, işlemek ya da paylaşmak.</li>
      </ul>
    ),
  },
  {
    id: "sorumluluk",
    title: "Sorumluluğun sınırları",
    content: (
      <>
        <p>
          Site bir öğrenci topluluğu tarafından gönüllü olarak işletilir ve “olduğu gibi” sunulur. İçeriklerin doğru ve güncel olması için özen
          gösterilse de eksiksiz ya da hatasız olduğu garanti edilmez; eğitim içerikleri bilgilendirme amaçlıdır.
        </p>
        <p>
          Sitede yer alan dış bağlantıların (ilanlar, formlar, sosyal medya vb.) içeriğinden ve bu sitelerin uygulamalarından {LEGAL.shortName} sorumlu
          değildir. Staj ve iş ilanları ilgili kurumlarca belirlenir; başvuru süreçleri doğrudan bu kurumlarla yürütülür.
        </p>
      </>
    ),
  },
  {
    id: "degisiklikler",
    title: "Değişiklikler ve uygulanacak hukuk",
    content: (
      <p>
        {LEGAL.shortName} bu koşulları gerektiğinde güncelleyebilir; güncel metin her zaman bu sayfada yayımlanır ve sayfanın başındaki tarih en son
        değişikliği gösterir. Bu koşullar Türkiye Cumhuriyeti hukukuna tabidir.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      current="/kullanim-kosullari"
      eyebrow="Koşullar"
      title="Kullanım Koşulları"
      intro="Siteyi, hesabını, mentörlük programını ve mezun rehberini kullanırken uyulması gereken kurallar."
      sections={sections}
    />
  );
}
