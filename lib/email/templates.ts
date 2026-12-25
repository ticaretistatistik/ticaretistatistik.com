// Etkinlik e-postalarının metinleri (Türkçe, sade HTML + düz metin). Kullanıcıdan gelen her değer kaçışlanır.
import { cancelHref, dateTimeLabel, passHref } from "@/lib/event-registration";
import { absoluteUrl } from "@/lib/site";
import { EMAIL_COLORS, escapeHtml as escape, renderEmailLayout } from "./layout";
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

const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? fullName;

function layout(heading: string, paragraphs: string[], registration: EmailRegistration, event: EmailEvent) {
  const pass = absoluteUrl(passHref(registration.pass_code));
  const cancel = absoluteUrl(cancelHref(registration.cancel_token));
  const when = dateTimeLabel(event.starts_at);
  const details = [`<strong>${escape(event.title)}</strong>`, escape(when), event.location ? escape(event.location) : null].filter(Boolean).join("<br>");

  const html = renderEmailLayout({
    heading,
    preheader: `${event.title} · ${when}`,
    content: `${paragraphs.map((value) => `<p style="margin:0 0 16px">${value}</p>`).join("\n")}
<p style="margin:20px 0 0;padding:16px 18px;background:${EMAIL_COLORS.soft};border-left:4px solid ${EMAIL_COLORS.tint}">${details}</p>`,
    button: { label: "Giriş kartımı aç", url: pass },
    after: `<p style="margin:20px 0 0;font-size:14px;color:${EMAIL_COLORS.muted}">Kapıda giriş kartındaki QR kodu okutulur. Ekran görüntüsü de olur.</p>`,
    reason: `Katılamayacaksan yerini başkasına bırakmak için <a href="${cancel}" target="_blank" style="color:${EMAIL_COLORS.link}">kaydını iptal et</a>. Bu e-postayı etkinlik kaydın nedeniyle aldın.`,
  });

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
