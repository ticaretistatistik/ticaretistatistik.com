import { mediaUrl, thumbPath, type StoredImage } from "@/lib/event-media";
import { cn } from "@/lib/utils";

/**
 * Afişi kırpmadan gösterir: görsel kutuya sığdırılır, boşluklar aynı görselin
 * bulanık hâliyle dolar (yatay ve dikey afişler aynı kartta düzgün durur).
 */
export function EventPoster({ image, alt, size = "thumb", className, priority }: { image: StoredImage; alt: string; size?: "thumb" | "full"; className?: string; priority?: boolean }) {
  const src = mediaUrl(size === "thumb" ? thumbPath(image.path) : image.path);
  return (
    <div className={cn("relative overflow-hidden bg-zinc-100 dark:bg-zinc-800", className)}>
      <img src={mediaUrl(thumbPath(image.path))} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
      <img
        src={src}
        alt={alt}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="relative h-full w-full object-contain"
      />
    </div>
  );
}
