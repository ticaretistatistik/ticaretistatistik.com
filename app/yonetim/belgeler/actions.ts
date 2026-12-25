"use server";

import { canPublish, getSession } from "@/lib/auth";
import { CERTIFICATE_BATCH, type CertificateMail } from "@/lib/certificate/mail";
import { readPdfAttachments } from "@/lib/email/attachments";
import { isEmailAddress, parseEmailContent, renderComposedEmail } from "@/lib/email/compose";
import { sendEmails } from "@/lib/email/send";
import type { EmailMessage } from "@/lib/email/transports";

export interface CertificateSendResult {
  /** Hiçbir e-posta gönderilmeden durduran sorun */
  error?: string;
  /** Gönderilemeyenler: gruptaki sıra → neden */
  failures: { index: number; reason: string }[];
}

const stop = (error: string): CertificateSendResult => ({ error, failures: [] });

/** Bir grup katılımcıya kendi belgesini gönderir. `test` ise tek belge, giriş yapan kişinin kendisine gider. */
export async function sendCertificates(formData: FormData): Promise<CertificateSendResult> {
  const session = await getSession();
  if (!session || !canPublish(session.profile?.role)) return stop("Belgeleri yalnızca yöneticiler ve editörler gönderebilir.");

  const intent = formData.get("intent");
  if (intent !== "send" && intent !== "test") return stop("Gönderilemedi; sayfayı yenileyip tekrar dene.");
  const test = intent === "test";

  let mails: CertificateMail[];
  try {
    mails = JSON.parse(String(formData.get("mails"))) as CertificateMail[];
    if (!Array.isArray(mails)) throw new Error();
  } catch {
    return stop("Gönderim listesi okunamadı.");
  }
  if (!mails.length || mails.length > (test ? 1 : CERTIFICATE_BATCH)) return stop("Gönderim listesi geçersiz.");

  const files = await readPdfAttachments(formData.getAll("certificates"), CERTIFICATE_BATCH);
  if (typeof files === "string") return stop(files);
  // Belge yanlış kişiye gitmesin: her e-postanın tam bir belgesi olmalı
  if (files.length !== mails.length) return stop("Belge sayısı alıcı sayısıyla eşleşmiyor.");

  const messages: EmailMessage[] = [];
  for (const [index, mail] of mails.entries()) {
    const to = test ? session.user.email : String(mail?.to ?? "");
    if (!to || !isEmailAddress(to)) return stop("Geçersiz e-posta adresi var.");
    const content = parseEmailContent({
      subject: String(mail.subject ?? ""),
      body: String(mail.body ?? ""),
      replyTo: String(formData.get("reply_to") ?? ""),
      buttonLabel: String(formData.get("button_label") ?? ""),
      buttonUrl: String(formData.get("button_url") ?? ""),
    });
    if (typeof content === "string") return stop(content);
    messages.push({ to, subject: test ? `[Deneme] ${content.subject}` : content.subject, ...renderComposedEmail(content), replyTo: content.replyTo, attachments: [files[index]] });
  }

  // Aynı adrese iki belge gidebilir (ortak e-posta); sonuç adresle değil sırayla eşlenir
  return { failures: (await sendEmails(messages)).map(({ index, reason }) => ({ index, reason })) };
}
