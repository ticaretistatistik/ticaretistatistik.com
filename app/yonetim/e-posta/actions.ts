"use server";

import { canPublish, getSession } from "@/lib/auth";
import { readPdfAttachments } from "@/lib/email/attachments";
import { EMAIL_ATTACHMENTS_MAX, EMAIL_RECIPIENTS_MAX, parseEmailContent, parseRecipients, renderComposedEmail } from "@/lib/email/compose";
import { sendEmails, type EmailFailure } from "@/lib/email/send";

export interface EmailFormState {
  status: "idle" | "tested" | "sent" | "partial" | "error";
  message?: string;
  failures?: EmailFailure[];
}

const FORBIDDEN = "E-postayı yalnızca yöneticiler ve editörler gönderebilir.";
const error = (message: string): EmailFormState => ({ status: "error", message });

const field = (formData: FormData, key: string) => String(formData.get(key) ?? "");
const contentFrom = (formData: FormData) =>
  parseEmailContent({
    subject: field(formData, "subject"),
    body: field(formData, "body"),
    replyTo: field(formData, "reply_to"),
    buttonLabel: field(formData, "button_label"),
    buttonUrl: field(formData, "button_url"),
  });

export async function sendComposedEmail(_prev: EmailFormState, formData: FormData): Promise<EmailFormState> {
  const session = await getSession();
  if (!session || !canPublish(session.profile?.role)) return error(FORBIDDEN);

  const content = contentFrom(formData);
  if (typeof content === "string") return error(content);
  const attachments = await readPdfAttachments(formData.getAll("attachments"), EMAIL_ATTACHMENTS_MAX);
  if (typeof attachments === "string") return error(attachments);

  const intent = formData.get("intent");
  if (intent !== "send" && intent !== "test") return error("Gönderilemedi; sayfayı yenileyip tekrar dene.");
  const test = intent === "test";
  let recipients: string[];
  if (test) {
    if (!session.user.email) return error("Hesabında e-posta adresi yok.");
    recipients = [session.user.email];
  } else {
    const { valid, invalid } = parseRecipients(field(formData, "recipients"));
    if (invalid.length) return error(`Geçersiz adres: ${invalid.slice(0, 5).join(", ")}`);
    if (!valid.length) return error("En az bir alıcı yaz.");
    if (valid.length > EMAIL_RECIPIENTS_MAX) return error(`Tek seferde en fazla ${EMAIL_RECIPIENTS_MAX} alıcıya gönderebilirsin.`);
    recipients = valid;
  }

  // Alıcılar birbirinin adresini görmesin: herkese ayrı e-posta
  const message = { subject: test ? `[Deneme] ${content.subject}` : content.subject, ...renderComposedEmail(content), replyTo: content.replyTo, attachments };
  const failures = await sendEmails(recipients.map((to) => ({ to, ...message })));

  if (test) return failures.length ? error(`Deneme gönderilemedi: ${failures[0].reason}`) : { status: "tested", message: `Deneme ${recipients[0]} adresine gönderildi.` };
  const sent = recipients.length - failures.length;
  if (failures.length) return { status: "partial", message: `${sent} kişiye gönderildi, ${failures.length} kişiye gönderilemedi.`, failures };
  return { status: "sent", message: `${sent} kişiye gönderildi.` };
}
