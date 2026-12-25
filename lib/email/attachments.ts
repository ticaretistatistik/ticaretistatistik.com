/** YALNIZCA SUNUCUDA: formdan gelen PDF eklerini doğrular. Sorun varsa kullanıcıya gösterilecek metni döndürür. */
import { EMAIL_ATTACHMENTS_MAX_BYTES } from "./compose";
import type { EmailAttachment } from "./transports";

export async function readPdfAttachments(values: FormDataEntryValue[], max: number): Promise<EmailAttachment[] | string> {
  const files = values.filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length !== values.length) return "Eklerden biri boş ya da okunamadı.";
  if (files.length > max) return `En fazla ${max} dosya eklenebilir.`;
  if (files.reduce((sum, file) => sum + file.size, 0) > EMAIL_ATTACHMENTS_MAX_BYTES) return "Eklerin toplamı 4 MB'ı aşıyor.";

  const attachments: EmailAttachment[] = [];
  for (const file of files) {
    const content = Buffer.from(await file.arrayBuffer());
    // Uzantıya değil içeriğe bakılır: PDF imzası ilk 1024 baytta olmalı
    if (!content.subarray(0, 1024).includes("%PDF-")) return `${file.name} geçerli bir PDF değil.`;
    const base = file.name.replace(/[\u0000-\u001f\u007f/\\"]/g, "").replace(/\.pdf$/i, "").slice(0, 100) || "belge";
    attachments.push({ filename: `${base}.pdf`, content });
  }
  return attachments;
}
