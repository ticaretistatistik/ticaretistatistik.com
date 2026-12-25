"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, FlaskConical, Send } from "lucide-react";
import { sendComposedEmail, type EmailFormState } from "@/app/yonetim/e-posta/actions";
import { EMAIL_BODY_MAX, EMAIL_RECIPIENTS_MAX, EMAIL_SUBJECT_MAX, parseRecipients, renderComposedEmail } from "@/lib/email/compose";
import type { EmailServiceInfo } from "@/lib/email/send";
import { cn } from "@/lib/utils";
import { ActionButton, Card, fieldClass, labelClass } from "./form-parts";

const PROVIDER_LABEL: Record<EmailServiceInfo["provider"], string> = { resend: "Resend", smtp: "SMTP", meyacove: "Meyacove" };
const EMPTY = { recipients: "", replyTo: "", subject: "", body: "" };

function ServiceStatus({ service }: { service: EmailServiceInfo | null }) {
  if (service) {
    return (
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Servis</dt>
          <dd className="text-foreground">{PROVIDER_LABEL[service.provider]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Gönderen</dt>
          <dd className="break-words text-foreground">{service.from}</dd>
        </div>
      </dl>
    );
  }
  return (
    <div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
      <p className="font-semibold">E-posta servisi tanımlı değil.</p>
      <p className="mt-1">Şunlardan birini Vercel&apos;de tanımlayıp siteyi yeniden yayınla:</p>
      <ul className="mt-2 space-y-1.5">
        <li>
          Resend: <code className="break-all">RESEND_API_KEY</code>
        </li>
        <li>
          Gmail: <code className="break-all">SMTP_USER</code>, <code className="break-all">SMTP_PASSWORD</code> (uygulama şifresi)
        </li>
        <li>
          Meyacove: <code className="break-all">MEYACOVE_URL</code>, <code className="break-all">MEYACOVE_SEND_KEY</code>
        </li>
      </ul>
    </div>
  );
}

/** Alıcı, konu ve mesaj; canlı önizleme, kendine deneme ve gönderim. */
export function EmailComposer({ service, ownEmail }: { service: EmailServiceInfo | null; ownEmail: string | null }) {
  const [state, action] = useActionState<EmailFormState, FormData>(sendComposedEmail, { status: "idle" });
  const [values, setValues] = useState(EMPTY);
  const [intent, setIntent] = useState<string | null>(null);
  const [preview, setPreview] = useState("");
  const { valid, invalid } = parseRecipients(values.recipients);
  const set = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value }));

  // Yeniden gönderimde e-postayı almış olanlara ikinci kez gitmesin: listede yalnızca başarısızlar kalır
  useEffect(() => {
    if (state.status === "sent") setValues(EMPTY);
    if (state.status === "partial") setValues((current) => ({ ...current, recipients: (state.failures ?? []).map(({ to }) => to).join("\n") }));
  }, [state]);

  // Önizleme her tuşta yeniden yüklenip titremesin
  useEffect(() => {
    const timer = setTimeout(() => setPreview(renderComposedEmail({ subject: values.subject || "Konu", body: values.body || "Mesajın burada görünür." }).html), 250);
    return () => clearTimeout(timer);
  }, [values.subject, values.body]);

  const failed = state.status === "error" || state.status === "partial";

  return (
    <form
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        // Niyet basılan düğmeden okunur; düğme belirsizse sunucu göndermez
        const chosen = ((event.nativeEvent as SubmitEvent).submitter?.closest("[data-intent]") as HTMLElement | null)?.dataset.intent ?? "";
        if (chosen === "send" && !window.confirm(`E-posta ${valid.length} kişiye gönderilecek ve geri alınamaz. Gönderilsin mi?`)) return;
        const formData = new FormData(event.currentTarget);
        formData.set("intent", chosen);
        // React formu sıfırlamasın diye action'ı kendimiz başlatırız (bkz. keepValues)
        startTransition(() => action(formData));
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="min-w-0 space-y-6">
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 md:p-6">
          <div>
            <label htmlFor="eposta-alicilar" className={labelClass}>
              Alıcılar
            </label>
            <textarea
              id="eposta-alicilar"
              name="recipients"
              value={values.recipients}
              onChange={set("recipients")}
              rows={3}
              spellCheck={false}
              placeholder="ayse@ornek.com, mehmet@ornek.com"
              aria-describedby="eposta-alici-sayisi"
              className={cn(fieldClass, "mt-1.5 resize-y")}
            />
            <p id="eposta-alici-sayisi" className={cn("mt-1 text-xs", invalid.length || valid.length > EMAIL_RECIPIENTS_MAX ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")}>
              {valid.length}/{EMAIL_RECIPIENTS_MAX} alıcı{invalid.length > 0 && ` · geçersiz: ${invalid.slice(0, 5).join(", ")}`}
            </p>
          </div>
          <div>
            <label htmlFor="eposta-yanit" className={labelClass}>
              Yanıt adresi <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
            </label>
            <input id="eposta-yanit" name="reply_to" type="email" value={values.replyTo} onChange={set("replyTo")} className={cn(fieldClass, "mt-1.5")} />
          </div>
          <div>
            <label htmlFor="eposta-konu" className={labelClass}>
              Konu
            </label>
            <input id="eposta-konu" name="subject" value={values.subject} onChange={set("subject")} maxLength={EMAIL_SUBJECT_MAX} required className={cn(fieldClass, "mt-1.5")} />
          </div>
          <div>
            <label htmlFor="eposta-mesaj" className={labelClass}>
              Mesaj
            </label>
            <textarea id="eposta-mesaj" name="body" value={values.body} onChange={set("body")} maxLength={EMAIL_BODY_MAX} rows={12} required className={cn(fieldClass, "mt-1.5 resize-y")} />
            <p className="mt-1 text-xs text-muted-foreground">Boş satır yeni paragraf başlatır; https:// ile başlayan adresler bağlantı olur.</p>
          </div>
        </section>

        <section>
          <p className={labelClass}>Önizleme</p>
          <iframe title="E-posta önizlemesi" srcDoc={preview} sandbox="" className="mt-2 h-[26rem] w-full rounded-2xl border border-border bg-white" />
        </section>
      </div>

      <div className="space-y-6">
        <Card title="Gönderim">
          <ServiceStatus service={service} />
          {service && (
            <div className="mt-4 space-y-2">
              <div data-intent="send">
                <ActionButton intent="send" onIntent={setIntent} activeIntent={intent} variant="primary" icon={<Send className="h-4 w-4" />}>
                  Gönder
                </ActionButton>
              </div>
              {ownEmail && (
                <div data-intent="test">
                  <ActionButton intent="test" onIntent={setIntent} activeIntent={intent} icon={<FlaskConical className="h-4 w-4" />}>
                    Kendime deneme gönder
                  </ActionButton>
                </div>
              )}
            </div>
          )}
          <div aria-live="polite" className="mt-3 text-sm">
            {state.message && (
              <p className={cn("flex items-start gap-1.5", failed ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-300")}>
                {failed ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                <span className="min-w-0 break-words">{state.message}</span>
              </p>
            )}
            {state.failures && (
              <>
                <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto text-xs text-muted-foreground">
                  {state.failures.map(({ to, reason }) => (
                    <li key={to} className="break-words">
                      <span className="text-foreground">{to}</span>: {reason}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Alıcı listesinde yalnızca bu adresler bırakıldı; yeniden gönderebilirsin.</p>
              </>
            )}
          </div>
        </Card>
      </div>
    </form>
  );
}
