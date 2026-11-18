import { calendarText, linkParts } from "@/lib/event-text";

/** Takvim açıklamasını düz metin olarak, bağlantıları tıklanabilir hâlde gösterir (HTML çalıştırılmaz). */
export function LinkedText({ html, className }: { html: string; className?: string }) {
  const text = calendarText(html);
  return (
    <div className={className}>
      {linkParts(text).map((part, index) =>
        part.href ? (
          <a key={index} href={part.href} target="_blank" rel="noopener noreferrer nofollow" className="break-all font-medium text-brand-accent underline-offset-2 hover:underline">
            {part.text}
          </a>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </div>
  );
}
