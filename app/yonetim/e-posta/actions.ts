"use server";

import { canPublish, getSession } from "@/lib/auth";
import { EMAIL_BODY_MAX, EMAIL_BUTTON_MAX, EMAIL_RECIPIENTS_MAX, EMAIL_SUBJECT_MAX, isEmailAddress, parseButtonUrl, parseRecipients, renderComposedEmail } from "@/lib/email/compose";
import { sendEmails, type EmailFailure } from "@/lib/email/send";

export interface EmailFormState {
  status: "idle" | "tested" | "sent" | "partial" | "error";
  message?: string;
  failures?: EmailFailure[];
}

const error = (message: string): EmailFormState => ({ status: "error", message });

export async function sendComposedEmail(_prev: EmailFormState, formData: FormData): Promise<EmailFormState> {
  const session = await getSession();
  if (!session || !canPublish(session.profile?.role)) return error("E-postayı yalnızca yöneticiler ve editörler gönderebilir.");

  const subject = String(formData.get("subject") ?? "").replace(/\s+/g, " ").trim();
  const body = String(formData.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  const replyTo = String(formData.get("reply_to") ?? "").trim();
  if (!subject || !body) return error("Konu ve mesajı doldur.");
  if (subject.length > EMAIL_SUBJECT_MAX || body.length > EMAIL_BODY_MAX) return error("Konu ya da mesaj çok uzun.");
  if (replyTo && !isEmailAddress(replyTo)) return error("Yanıt adresi geçerli değil.");

  const buttonLabel = String(formData.get("button_label") ?? "").trim().slice(0, EMAIL_BUTTON_MAX);
  const buttonInput = String(formData.get("button_url") ?? "").trim();
  const buttonUrl = parseButtonUrl(buttonInput);
  if (buttonInput && !buttonUrl) return error("Düğme bağlantısı geçerli değil.");
  if (Boolean(buttonLabel) !== Boolean(buttonUrl)) return error("Düğme için hem yazı hem bağlantı gir ya da ikisini de boş bırak.");
  const button = buttonUrl ? { label: buttonLabel, url: buttonUrl } : null;

  const intent = formData.get("intent");
  if (intent !== "send" && intent !== "test") return error("Gönderilemedi; sayfayı yenileyip tekrar dene.");
  const test = intent === "test";
  let recipients: string[];
  if (test) {
    if (!session.user.email) return error("Hesabında e-posta adresi yok.");
    recipients = [session.user.email];
  } else {
    const { valid, invalid } = parseRecipients(String(formData.get("recipients") ?? ""));
    if (invalid.length) return error(`Geçersiz adres: ${invalid.slice(0, 5).join(", ")}`);
    if (!valid.length) return error("En az bir alıcı yaz.");
    if (valid.length > EMAIL_RECIPIENTS_MAX) return error(`Tek seferde en fazla ${EMAIL_RECIPIENTS_MAX} alıcıya gönderebilirsin.`);
    recipients = valid;
  }

  // Alıcılar birbirinin adresini görmesin: herkese ayrı e-posta
  const content = { subject: test ? `[Deneme] ${subject}` : subject, ...renderComposedEmail({ subject, body, button }), ...(replyTo && { replyTo }) };
  const failures = await sendEmails(recipients.map((to) => ({ to, ...content })));

  if (test) return failures.length ? error(`Deneme gönderilemedi: ${failures[0].reason}`) : { status: "tested", message: `Deneme ${recipients[0]} adresine gönderildi.` };
  const sent = recipients.length - failures.length;
  if (failures.length) return { status: "partial", message: `${sent} kişiye gönderildi, ${failures.length} kişiye gönderilemedi.`, failures };
  return { status: "sent", message: `${sent} kişiye gönderildi.` };
}
