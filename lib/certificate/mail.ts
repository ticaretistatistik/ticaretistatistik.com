// Belgelerin e-postayla gönderimi: tarayıcı ve sunucunun ortak sınırları ve veri biçimi
/** Tek istekte gönderilen belge sayısı (istek boyutu ve ilerleme göstergesi için küçük tutulur). */
export const CERTIFICATE_BATCH = 5;

export interface CertificateMail {
  to: string;
  subject: string;
  /** Yer tutucuları doldurulmuş Markdown */
  body: string;
}
