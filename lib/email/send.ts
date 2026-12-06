/**
 * YALNIZCA SUNUCUDA: e-posta gönderimi.
 *
 * Servis Vercel Marketplace üzerinden kurulur (`vercel integration discover --category messaging`,
 * ardından `vercel integration add …` ve `vercel env pull`). Kurulduğunda `transport` bu dosyada,
 * servisin kendi SDK'sı ve ortam değişkenleriyle bağlanır. Bağlanana kadar e-postalar sessizce
 * atlanır: kayıt, iptal ve yoklama e-posta olmadan da çalışır, gönderilmemiş e-postalar
 * outbox'ta (`*_sent_at` boş) bekler ve servis bağlanınca ilk taramada gider.
 */
export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

type EmailTransport = (message: EmailMessage) => Promise<void>;

const transport: EmailTransport | null = null;

/** Gönderen adres (servis bağlanınca alan adı doğrulanmış olmalı). */
export const EMAIL_FROM = "İstatistik Topluluğu <etkinlik@ticaretistatistik.com>";

export function isEmailConfigured() {
  return transport !== null;
}

/** Gönderir; başarısızsa false döner (çağıran outbox kaydını geri alır, sonraki taramada yeniden denenir). */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  if (!transport) return false;
  try {
    await transport(message);
    return true;
  } catch (error) {
    console.error("E-posta gönderilemedi:", error instanceof Error ? error.message : error);
    return false;
  }
}
