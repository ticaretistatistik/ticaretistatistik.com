/**
 * YALNIZCA SUNUCUDA: e-posta gönderimi. Servis ortam değişkenleriyle seçilir (transports.ts).
 * Servis tanımlı değilse e-postalar sessizce atlanır: kayıt, iptal ve yoklama e-posta olmadan da
 * çalışır, gönderilmemiş e-postalar outbox'ta (`*_sent_at` boş) bekler ve ilk taramada gider.
 */
import { createEmailTransport, EmailError, type EmailMessage, type EmailProvider } from "./transports";

export type { EmailMessage } from "./transports";

export interface EmailServiceInfo {
  provider: EmailProvider;
  from: string;
}

/** Panelde gösterilecek servis bilgisi (gizli değer içermez); servis tanımlı değilse null. */
export function emailServiceInfo(): EmailServiceInfo | null {
  const transport = createEmailTransport();
  if (!transport) return null;
  transport.close();
  return { provider: transport.provider, from: transport.from };
}

export function isEmailConfigured() {
  return emailServiceInfo() !== null;
}

export interface EmailFailure {
  to: string;
  reason: string;
}

/**
 * E-postaları tek bağlantıyla sırayla gönderir, gönderilemeyenleri döndürür.
 * Servis kaynaklı bir hatada durur; denenmeyen alıcılar da listede yer alır.
 */
export async function sendEmails(messages: EmailMessage[]): Promise<EmailFailure[]> {
  const transport = createEmailTransport();
  if (!transport) return messages.map(({ to }) => ({ to, reason: "E-posta servisi tanımlı değil." }));

  const failures: EmailFailure[] = [];
  try {
    for (const [index, message] of messages.entries()) {
      try {
        await transport.send(message);
      } catch (error) {
        const reason = error instanceof EmailError ? error.message : "Beklenmeyen hata.";
        console.error("E-posta gönderilemedi:", reason);
        failures.push({ to: message.to, reason });
        if (error instanceof EmailError && error.fatal) {
          failures.push(...messages.slice(index + 1).map(({ to }) => ({ to, reason: "Denenmedi." })));
          break;
        }
      }
    }
  } finally {
    transport.close();
  }
  return failures;
}

/** Gönderir; başarısızsa false döner (çağıran outbox kaydını geri alır, sonraki taramada yeniden denenir). */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  return (await sendEmails([message])).length === 0;
}
