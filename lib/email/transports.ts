/**
 * YALNIZCA SUNUCUDA: e-posta servisleri. Her servis `EmailTransport` arayüzünü uygular;
 * hangisinin kullanılacağını `createEmailTransport` ortam değişkenlerinden seçer (README → E-posta).
 */
import nodemailer, { type Transporter } from "nodemailer";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
}

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Yalnızca PDF (bkz. attachments.ts) */
  attachments?: EmailAttachment[];
}

export type EmailProvider = "resend" | "smtp" | "meyacove";

export interface EmailTransport {
  readonly provider: EmailProvider;
  /** Alıcının göreceği gönderen. */
  readonly from: string;
  /** Kabul edilmezse `EmailError` fırlatır. */
  send(message: EmailMessage): Promise<void>;
  /** Açık bağlantı varsa kapatır. */
  close(): void;
}

/** `fatal`: sorun alıcıda değil serviste (anahtar, bağlantı, sınır); kalan alıcıları denemek boşuna. */
export class EmailError extends Error {
  readonly fatal: boolean;

  constructor(message: string, fatal = false) {
    super(message);
    this.name = "EmailError";
    this.fatal = fatal;
  }
}

const TIMEOUT_MS = 30_000;
const TIMEOUT_MESSAGE = "Servis zamanında yanıt vermedi; bu e-posta yine de ulaşmış olabilir.";
const PDF_TYPE = "application/pdf";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** JSON API ile çalışan servislerin ortak kısmı. */
abstract class HttpTransport implements EmailTransport {
  abstract readonly provider: EmailProvider;
  readonly from: string;
  private readonly endpoint: string;
  private readonly apiKey: string;

  constructor(endpoint: string, apiKey: string, from: string) {
    this.endpoint = endpoint;
    this.apiKey = apiKey;
    this.from = from;
  }

  protected abstract payload(message: EmailMessage): Record<string, unknown>;

  /** Başarılı yanıtın gövdesini denetler. */
  protected verify(_body: Record<string, unknown>): void {}

  async send(message: EmailMessage): Promise<void> {
    for (let attempt = 0; ; attempt += 1) {
      const response = await this.post(message);
      const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (response.ok) return this.verify(body);

      const retryAfter = Number(response.headers.get("retry-after") ?? 1);
      // Saniyelik istek sınırı: kısa süre bekleyip yeniden dene
      if (response.status === 429 && attempt < 3 && retryAfter <= 5) {
        await wait(Math.max(retryAfter, 1) * 1000);
        continue;
      }
      const detail = [body.message, body.error].find((value) => typeof value === "string");
      throw new EmailError(`${detail ?? "İstek reddedildi"} (${response.status})`, [401, 403, 429].includes(response.status) || response.status >= 500);
    }
  }

  close() {}

  private async post(message: EmailMessage) {
    try {
      return await fetch(this.endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(this.payload(message)),
        cache: "no-store",
        // Anahtar başka bir adrese taşınmasın
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new EmailError(timedOut ? TIMEOUT_MESSAGE : "Servise bağlanılamadı.", true);
    }
  }
}

export class ResendTransport extends HttpTransport {
  readonly provider = "resend";

  constructor(apiKey: string, from: string, endpoint = "https://api.resend.com/emails") {
    super(endpoint, apiKey, from);
  }

  protected payload({ to, subject, html, text, replyTo, attachments }: EmailMessage) {
    return {
      from: this.from,
      to: [to],
      subject,
      html,
      text,
      ...(replyTo && { reply_to: replyTo }),
      ...(attachments?.length && { attachments: attachments.map(({ filename, content }) => ({ filename, content: content.toString("base64") })) }),
    };
  }
}

/** Meyacove uygulama gönderimi (`mcs_` anahtarı). Gönderen adresi anahtar belirler; yalnızca görünen ad gönderilir. */
export class MeyacoveTransport extends HttpTransport {
  readonly provider = "meyacove";
  private readonly fromName: string;

  constructor(baseUrl: string, apiKey: string, fromName: string) {
    super(new URL("/api/v1/send", baseUrl).toString(), apiKey, `${fromName} (gönderim anahtarının adresi)`);
    this.fromName = fromName;
  }

  protected payload({ to, subject, html, text, replyTo, attachments }: EmailMessage) {
    return {
      to: [to],
      subject,
      html,
      text,
      fromName: this.fromName,
      ...(replyTo && { replyTo }),
      ...(attachments?.length && { attachments: attachments.map(({ filename, content }) => ({ filename, contentType: PDF_TYPE, content: content.toString("base64") })) }),
    };
  }

  protected verify(body: Record<string, unknown>) {
    // 202 dönse bile alıcı reddedilmiş olabilir (var olmayan adres, bastırma listesi)
    if (Array.isArray(body.rejected) && body.rejected.length) throw new EmailError("Alıcı adresi reddedildi.");
  }
}

export interface SmtpOptions {
  host: string;
  port: number;
  user: string;
  password: string;
}

/** SMTP: Gmail uygulama şifresi, Meyacove'un SMTP'si ya da başka bir posta sunucusu. */
export class SmtpTransport implements EmailTransport {
  readonly provider = "smtp";
  readonly from: string;
  private readonly client: Transporter;

  constructor({ host, port, user, password }: SmtpOptions, from: string) {
    this.from = from;
    this.client = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      // Şifre hiçbir zaman şifresiz bağlantıdan gitmesin
      requireTLS: port !== 465,
      auth: { user, pass: password },
      // Toplu gönderimde her alıcı için yeniden giriş yapılmasın
      pool: true,
      maxConnections: 1,
      connectionTimeout: TIMEOUT_MS,
      greetingTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }

  async send(message: EmailMessage): Promise<void> {
    try {
      const { attachments = [], ...rest } = message;
      await this.client.sendMail({ from: this.from, ...rest, attachments: attachments.map((attachment) => ({ ...attachment, contentType: PDF_TYPE })) });
    } catch (error) {
      throw SmtpTransport.toEmailError(error as { code?: string; responseCode?: number; response?: string });
    }
  }

  close() {
    this.client.close();
  }

  private static toEmailError({ code, responseCode, response }: { code?: string; responseCode?: number; response?: string }) {
    if (code === "EAUTH") return new EmailError("Giriş reddedildi. SMTP_USER ile SMTP_PASSWORD'ü (uygulama şifresini) kontrol et.", true);
    if (code === "EENVELOPE" || code === "EMESSAGE") return new EmailError(`Sunucu e-postayı reddetti: ${response ?? responseCode}`);
    if (code === "ETIMEDOUT") return new EmailError(TIMEOUT_MESSAGE, true);
    return new EmailError("Posta sunucusuna bağlanılamadı ya da gönderim yarıda kaldı.", true);
  }
}

const DEFAULT_NAME = "İstatistik Topluluğu";
const DEFAULT_FROM = `${DEFAULT_NAME} <etkinlik@ticaretistatistik.com>`;

type Env = Record<string, string | undefined>;

const FACTORIES: Record<EmailProvider, (env: Env) => EmailTransport | null> = {
  resend: (env) => (env.RESEND_API_KEY ? new ResendTransport(env.RESEND_API_KEY, env.EMAIL_FROM || DEFAULT_FROM) : null),

  meyacove: (env) => {
    if (!env.MEYACOVE_URL || !env.MEYACOVE_SEND_KEY) return null;
    const url = new URL(env.MEYACOVE_URL);
    if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("MEYACOVE_URL https:// ile başlamalı.");
    const name = env.EMAIL_FROM?.split("<")[0].trim() || DEFAULT_NAME;
    return new MeyacoveTransport(url.origin, env.MEYACOVE_SEND_KEY, name);
  },

  smtp: (env) => {
    if (!env.SMTP_USER || !env.SMTP_PASSWORD) return null;
    const host = env.SMTP_HOST || "smtp.gmail.com";
    // Google uygulama şifresini dörtlü gruplar hâlinde gösterir; boşluklar şifreye dahil değildir
    const password = host === "smtp.gmail.com" ? env.SMTP_PASSWORD.replace(/\s/g, "") : env.SMTP_PASSWORD;
    return new SmtpTransport({ host, port: Number(env.SMTP_PORT || 465), user: env.SMTP_USER, password }, env.EMAIL_FROM || `${DEFAULT_NAME} <${env.SMTP_USER}>`);
  },
};

/** `EMAIL_PROVIDER` verilmişse yalnızca onu, verilmemişse değişkenleri tanımlı ilk servisi kurar. Hiçbiri yoksa null. */
export function createEmailTransport(env: Env = process.env): EmailTransport | null {
  const providers = Object.keys(FACTORIES) as EmailProvider[];
  const selected = env.EMAIL_PROVIDER ? providers.filter((provider) => provider === env.EMAIL_PROVIDER) : providers;
  for (const provider of selected) {
    try {
      const transport = FACTORIES[provider](env);
      if (transport) return transport;
    } catch (error) {
      console.error(`E-posta servisi kurulamadı (${provider}):`, error instanceof Error ? error.message : error);
    }
  }
  return null;
}
