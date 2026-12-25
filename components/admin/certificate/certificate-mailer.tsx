"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FlaskConical, Loader2, Send, Square } from "lucide-react";
import { sendCertificates } from "@/app/yonetim/belgeler/actions";
import { CERTIFICATE_BATCH, type CertificateMail } from "@/lib/certificate/mail";
import type { Participant } from "@/lib/certificate/template";
import { EMAIL_BUTTON_MAX, EMAIL_SUBJECT_MAX, escapeMarkdown, isEmailAddress, parseEmailContent, renderComposedEmail } from "@/lib/email/compose";
import type { EmailServiceInfo } from "@/lib/email/send";
import { cn } from "@/lib/utils";
import { ServiceStatus } from "../email-parts";
import { fieldClass } from "../form-parts";
import { Field, Section } from "./certificate-studio";

export interface MailAccount {
  service: EmailServiceInfo | null;
  ownEmail: string | null;
}

interface CertificateMailerProps {
  mail: MailAccount;
  participants: Participant[];
  /** Önizlemede seçili katılımcı (liste yoksa örnek) */
  current: Participant;
  columns: { index: number; label: string }[];
  fill: (text: string, participant: Participant) => string;
  certificateFor: (participant: Participant) => Promise<File>;
}

const DEFAULT_TEXT = {
  subject: "{etkinlik} katılım belgen",
  body: "Merhaba {ad},\n\n{tarih} tarihinde düzenlediğimiz **{etkinlik}** etkinliğine katıldığın için teşekkür ederiz. Katılım belgeni bu e-postanın ekinde bulabilirsin.\n\nYeni etkinliklerimizde görüşmek üzere!",
  replyTo: "",
  buttonLabel: "",
  buttonUrl: "",
};

const buttonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

/** Hücrelerinin çoğu e-posta adresi olan ilk sütun. */
function guessEmailColumn(participants: Participant[], columns: { index: number }[]) {
  const sample = participants.slice(0, 20);
  return columns.find(({ index }) => sample.filter(({ cells }) => isEmailAddress((cells[index] ?? "").trim())).length > sample.length / 2)?.index ?? null;
}

/** Belgeleri e-postayla gönderme: herkese yalnızca kendi PDF'i, küçük gruplar hâlinde. */
export function CertificateMailer({ mail, participants, current, columns, fill, certificateFor }: CertificateMailerProps) {
  const [text, setText] = useState(DEFAULT_TEXT);
  // undefined: kullanıcı seçmedi, tahmin kullanılır
  const [chosenColumn, setChosenColumn] = useState<number | null | undefined>(undefined);
  const [sentRows, setSentRows] = useState<ReadonlySet<number>>(new Set());
  const [failures, setFailures] = useState<{ row: number; name: string; to: string; reason: string }[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [preview, setPreview] = useState("");
  const stopRef = useRef(false);

  const guess = useMemo(() => guessEmailColumn(participants, columns), [participants, columns]);
  const column = chosenColumn === undefined ? guess : chosenColumn;
  const addressOf = (participant: Participant) => (column === null ? "" : (participant.cells[column] ?? "").trim());
  const withAddress = participants.filter((participant) => isEmailAddress(addressOf(participant)));
  const missing = column === null ? [] : participants.filter((participant) => !isEmailAddress(addressOf(participant)));
  const pending = withAddress.filter(({ row }) => !sentRows.has(row));
  const sending = progress !== null;

  /** Yer tutucular doldurulmuş e-posta; tablodan gelen değerler mesajda biçim sayılmaz. */
  const mailFor = (participant: Participant): CertificateMail => ({
    to: addressOf(participant),
    subject: fill(text.subject, participant),
    body: fill(text.body, { ...participant, name: escapeMarkdown(participant.name), number: escapeMarkdown(participant.number), cells: participant.cells.map(escapeMarkdown) }),
  });
  const contentFor = (participant: Participant) => parseEmailContent({ ...text, ...mailFor(participant) });

  const previewContent = contentFor(current);
  const previewKey = JSON.stringify(previewContent);
  useEffect(() => {
    const timer = setTimeout(() => {
      const content = JSON.parse(previewKey) as typeof previewContent;
      if (typeof content !== "string") setPreview(renderComposedEmail(content, window.location.origin).html);
    }, 250);
    return () => clearTimeout(timer);
  }, [previewKey]);

  // Gönderim sürerken sayfa kapanırsa kimlere gittiği bilgisi kaybolur
  useEffect(() => {
    if (!sending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      stopRef.current = true;
    };
  }, [sending]);

  async function submit(intent: "test" | "send", batch: Participant[]) {
    const formData = new FormData();
    formData.set("intent", intent);
    formData.set("mails", JSON.stringify(batch.map(mailFor)));
    formData.set("reply_to", text.replyTo);
    formData.set("button_label", text.buttonLabel);
    formData.set("button_url", text.buttonUrl);
    for (const participant of batch) formData.append("certificates", await certificateFor(participant));
    return sendCertificates(formData);
  }

  async function sendTest() {
    const content = contentFor(current);
    if (typeof content === "string") return setStatus({ ok: false, message: content });
    setStatus(null);
    setProgress({ done: 0, total: 1 });
    try {
      const { error, failures: failed } = await submit("test", [current]);
      const problem = error ?? failed[0]?.reason;
      setStatus(problem ? { ok: false, message: `Deneme gönderilemedi: ${problem}` } : { ok: true, message: `${current.name} adına hazırlanan belge ${mail.ownEmail} adresine gönderildi.` });
    } catch {
      setStatus({ ok: false, message: "Sunucuya ulaşılamadı; tekrar dene." });
    } finally {
      setProgress(null);
    }
  }

  async function sendAll() {
    const queue = pending;
    const invalid = queue.map(contentFor).find((content) => typeof content === "string");
    if (invalid) return setStatus({ ok: false, message: invalid as string });
    if (!window.confirm(`${queue.length} kişiye kendi katılım belgesi gönderilecek ve geri alınamaz. Gönderilsin mi?`)) return;

    stopRef.current = false;
    setStatus(null);
    setFailures([]);
    setProgress({ done: 0, total: queue.length });
    let sent = 0;
    let problem: string | null = null;
    try {
      for (let start = 0; start < queue.length && !stopRef.current && !problem; start += CERTIFICATE_BATCH) {
        const batch = queue.slice(start, start + CERTIFICATE_BATCH);
        let result;
        try {
          result = await submit("send", batch);
        } catch {
          problem = `Bağlantı koptu. Şu kişilere gitmiş olabilir, yeniden göndermeden önce kontrol et: ${batch.map(({ name }) => name).join(", ")}.`;
          break;
        }
        if (result.error) {
          problem = result.error;
          break;
        }
        const failed = new Map(result.failures.map(({ index, reason }) => [index, reason]));
        const delivered = batch.filter((_, index) => !failed.has(index));
        sent += delivered.length;
        setSentRows((rows) => new Set([...rows, ...delivered.map(({ row }) => row)]));
        setFailures((list) => [...list, ...batch.flatMap((participant, index) => (failed.has(index) ? [{ row: participant.row, name: participant.name, to: addressOf(participant), reason: failed.get(index) ?? "" }] : []))]);
        // Gruptakilerin hiçbiri gitmediyse sorun büyük ihtimalle serviste; kalanları zorlama
        if (!delivered.length) problem = "Bu gruptaki hiçbir e-posta gönderilemediği için durduruldu.";
        setProgress({ done: Math.min(start + batch.length, queue.length), total: queue.length });
      }
    } catch {
      problem = "Gönderim sırasında beklenmeyen bir hata oluştu.";
    }
    setProgress(null);
    const left = queue.length - sent;
    setStatus({ ok: !problem && !left, message: [`${sent} belge gönderildi${left ? `, ${left} belge gönderilmedi` : ""}.`, problem].filter(Boolean).join(" ") });
  }

  const set = (key: keyof typeof DEFAULT_TEXT) => (event: { target: { value: string } }) => setText((previous) => ({ ...previous, [key]: event.target.value }));

  return (
    <Section step={4} title="E-posta ile gönder" hint="İsteğe bağlı. Herkese yalnızca kendi belgesi gider; {ad}, {etkinlik} gibi yer tutucular burada da çalışır.">
      <ServiceStatus service={mail.service} />
      {mail.service && (
        <>
          <fieldset disabled={sending} className="mt-5 grid grid-cols-1 gap-4 disabled:opacity-60 sm:grid-cols-2">
            <Field id="belge-eposta-sutunu" label="E-posta sütunu">
              <select
                id="belge-eposta-sutunu"
                value={column ?? ""}
                onChange={(event) => setChosenColumn(event.target.value === "" ? null : Number(event.target.value))}
                className={cn(fieldClass, participants.length > 0 && column === null && "border-amber-500")}
              >
                <option value="">Seç</option>
                {columns.map((option) => (
                  <option key={option.index} value={option.index}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="belge-eposta-yanit" label="Yanıt adresi (isteğe bağlı)">
              <input id="belge-eposta-yanit" type="email" value={text.replyTo} onChange={set("replyTo")} className={fieldClass} />
            </Field>
            <Field id="belge-eposta-konu" label="Konu" className="sm:col-span-2">
              <input id="belge-eposta-konu" value={text.subject} onChange={set("subject")} maxLength={EMAIL_SUBJECT_MAX} className={fieldClass} />
            </Field>
            <Field id="belge-eposta-mesaj" label="Mesaj" hint="**kalın**, [bağlantı yazısı](https://…)" className="sm:col-span-2">
              <textarea id="belge-eposta-mesaj" value={text.body} onChange={set("body")} rows={8} maxLength={5000} className={cn(fieldClass, "resize-y")} />
            </Field>
            <Field id="belge-eposta-dugme" label="Düğme yazısı (isteğe bağlı)">
              <input id="belge-eposta-dugme" value={text.buttonLabel} onChange={set("buttonLabel")} maxLength={EMAIL_BUTTON_MAX} placeholder="Ankete katıl" className={fieldClass} />
            </Field>
            <Field id="belge-eposta-adres" label="Düğme bağlantısı">
              <input id="belge-eposta-adres" inputMode="url" value={text.buttonUrl} onChange={set("buttonUrl")} placeholder="https://forms.gle/…" className={fieldClass} />
            </Field>
          </fieldset>

          <iframe title="Belge e-postası önizlemesi" srcDoc={preview} sandbox="" className="mt-5 h-[34rem] w-full rounded-2xl border border-border bg-white" />
          {typeof previewContent === "string" && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">{previewContent}</p>}

          {column !== null && (
            <p className="mt-4 text-sm text-muted-foreground">
              <strong className="text-foreground">{pending.length}</strong> kişiye gönderilecek
              {sentRows.size > 0 && ` · ${sentRows.size} kişiye gönderildi`}
              {missing.length > 0 && (
                <span className="text-amber-700 dark:text-amber-300">
                  {" "}
                  · {missing.length} kişinin geçerli e-postası yok: {missing.slice(0, 5).map(({ name }) => name).join(", ")}
                  {missing.length > 5 && "…"}
                </span>
              )}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={sendAll} disabled={sending || !pending.length} className={cn(buttonClass, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {pending.length ? `${pending.length} belgeyi gönder` : "Gönder"}
            </button>
            {mail.ownEmail && (
              <button type="button" onClick={sendTest} disabled={sending} className={cn(buttonClass, "border border-border bg-background text-foreground hover:bg-muted")}>
                <FlaskConical className="h-4 w-4" />
                Kendime deneme gönder
              </button>
            )}
            {sending && progress.total > 1 && (
              <button type="button" onClick={() => (stopRef.current = true)} className={cn(buttonClass, "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <Square className="h-4 w-4" />
                Durdur
              </button>
            )}
          </div>

          <div aria-live="polite" className="mt-3 text-sm">
            {progress && progress.total > 1 && (
              <p className="text-muted-foreground">
                {progress.done} / {progress.total} kişi işlendi. Bitene kadar sayfayı kapatma.
              </p>
            )}
            {status && (
              <p className={cn("flex items-start gap-1.5", status.ok ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600 dark:text-rose-400")}>
                {status.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                <span className="min-w-0 break-words">{status.message}</span>
              </p>
            )}
            {failures.length > 0 && (
              <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto text-xs text-muted-foreground">
                {failures.map(({ row, name, to, reason }) => (
                  <li key={row} className="break-words">
                    <span className="text-foreground">
                      {name} ({to})
                    </span>
                    : {reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Section>
  );
}
