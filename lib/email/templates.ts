// Etkinlik e-postalarının metinleri (Türkçe, sade HTML + düz metin). Kullanıcıdan gelen her değer kaçışlanır.
import { cancelHref, dateTimeLabel, passHref } from "@/lib/event-registration";
import { absoluteUrl } from "@/lib/site";
import type { EmailMessage } from "./send";

export interface EmailEvent {
  title: string;
  starts_at: string;
  location: string | null;
}

export interface EmailRegistration {
  email: string;
  full_name: string;
  status: "registered" | "waitlisted" | "cancelled";
  pass_code: string;
  cancel_token: string;
}

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? fullName;

function layout(heading: string, paragraphs: string[], registration: EmailRegistration, event: EmailEvent) {
  const pass = absoluteUrl(passHref(registration.pass_code));
  const cancel = absoluteUrl(cancelHref(registration.cancel_token));
  const when = dateTimeLabel(event.starts_at);
  const details = [`<strong>${escape(event.title)}</strong>`, escape(when), event.location ? escape(event.location) : null].filter(Boolean).join("<br>");

  const html = `<!doctype html>
<html lang="tr"><body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
<tr><td>
<p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#2563eb">İstatistik Topluluğu</p>
<h1 style="margin:0 0 16px;font-size:22px">${escape(heading)}</h1>
${paragraphs.map((text) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.55">${text}</p>`).join("\n")}
<p style="margin:16px 0;padding:14px 16px;background:#f4f4f5;border-radius:12px;font-size:14px;line-height:1.6">${details}</p>
<p style="margin:20px 0"><a href="${pass}" style="display:inline-block;background:#1e3a8a;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px">Giriş kartımı aç</a></p>
<p style="margin:0 0 8px;font-size:13px;color:#52525b">Kapıda giriş kartındaki QR kodu okutulur. Ekran görüntüsü de olur.</p>
<p style="margin:24px 0 0;font-size:12px;color:#71717a">Katılamayacaksan yerini başkasına bırakmak için <a href="${cancel}" style="color:#71717a">kaydını iptal et</a>. Bu e-postayı etkinlik kaydın nedeniyle aldın.</p>
</td></tr></table></body></html>`;

  const text = [
    "İstatistik Topluluğu",
    "",
    heading,
    "",
    ...paragraphs.map((value) => value.replace(/<[^>]+>/g, "")),
    "",
    event.title,
    when,
    event.location ?? "",
    "",
    `Giriş kartın: ${pass}`,
    `Kaydını iptal et: ${cancel}`,
  ].join("\n");

  return { html, text };
}

export function confirmationEmail(registration: EmailRegistration, event: EmailEvent): EmailMessage {
  const waitlisted = registration.status === "waitlisted";
  const heading = waitlisted ? "Yedek listedesin" : "Kaydın alındı";
  const paragraphs = waitlisted
    ? [
        `Merhaba ${escape(firstName(registration.full_name))},`,
        "Etkinliğin kontenjanı dolu olduğu için seni yedek listeye aldık. Yer açılırsa sıradaki kişi olarak kendiliğinden kayıtlı olursun ve sana e-posta göndeririz.",
      ]
    : [`Merhaba ${escape(firstName(registration.full_name))},`, "Etkinliğe kaydın alındı, seni aramızda görmek için sabırsızlanıyoruz."];
  return { to: registration.email, subject: `${waitlisted ? "Yedek listedesin" : "Kaydın alındı"}: ${event.title}`, ...layout(heading, paragraphs, registration, event) };
}

export function promotionEmail(registration: EmailRegistration, event: EmailEvent): EmailMessage {
  const paragraphs = [
    `Merhaba ${escape(firstName(registration.full_name))},`,
    "Yer açıldı ve yedek listeden asil listeye geçtin. Kaydın artık kesin; giriş kartın aşağıda.",
  ];
  return { to: registration.email, subject: `Yer açıldı, kaydın kesinleşti: ${event.title}`, ...layout("Kaydın kesinleşti", paragraphs, registration, event) };
}

export function reminderEmail(registration: EmailRegistration, event: EmailEvent): EmailMessage {
  const paragraphs = [`Merhaba ${escape(firstName(registration.full_name))},`, "Kaydolduğun etkinlik yaklaşıyor. Girişte QR kodunu okutmak için giriş kartını hazır tut."];
  return { to: registration.email, subject: `Hatırlatma: ${event.title}`, ...layout("Etkinlik yaklaşıyor", paragraphs, registration, event) };
}
