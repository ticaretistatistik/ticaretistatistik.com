import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import type { BlogAuthor, BlogPost } from "@/lib/blog";
import { cn } from "@/lib/utils";

const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

export function formatPostDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

export function AuthorAvatars({ authors, size = 32 }: { authors: BlogAuthor[]; size?: number }) {
  if (!authors.length) return null;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex shrink-0 -space-x-2">
        {authors.slice(0, 3).map((author) => (
          <img
            key={author.key}
            src={author.imageUrl ?? "/img/icon-192.png"}
            alt=""
            width={size}
            height={size}
            loading="lazy"
            style={{ width: size, height: size }}
            className="rounded-full border-2 border-card bg-muted object-cover"
          />
        ))}
      </div>
      <p className="truncate text-sm text-muted-foreground">
        {authors[0].name}
        {authors.length > 1 && ` +${authors.length - 1}`}
      </p>
    </div>
  );
}

function Cover({ post, className }: { post: BlogPost; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {post.coverUrl ? (
        <img
          src={post.coverUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/spot:scale-[1.03] motion-reduce:transition-none"
        />
      ) : (
        <div className="relative isolate flex h-full w-full items-end bg-brand-navy p-5">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-dots text-white/[0.10]" />
          <BrandMark className="absolute -right-10 -top-10 -z-10 w-48 opacity-[0.18]" disc="#94A6F0" line="#1F274B" />
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
            <FileText className="h-5 w-5" />
          </span>
        </div>
      )}
    </div>
  );
}

export function PostCard({ post, authors, featured = false }: { post: BlogPost; authors: BlogAuthor[]; featured?: boolean }) {
  return (
    <SpotlightCard className="h-full">
      <Link
        href={post.permalink}
        className={cn("flex h-full flex-col focus-visible:outline-none", featured && "md:grid md:grid-cols-2")}
      >
        <Cover post={post} className={cn("aspect-[16/9] border-b border-border", featured && "md:aspect-auto md:h-full md:border-b-0 md:border-r")} />
        <div className={cn("flex flex-1 flex-col p-6", featured ? "md:p-10" : "md:p-7")}>
          <div className="flex flex-wrap items-center gap-2">
            <time dateTime={post.publishedAt} className="text-sm text-muted-foreground">
              {formatPostDate(post.publishedAt)}
            </time>
            {post.tags[0] && (
              <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                #{post.tags[0]}
              </span>
            )}
          </div>
          <h2 className={cn("mt-4 font-serif font-normal leading-snug text-foreground", featured ? "text-3xl md:text-4xl" : "text-2xl")}>
            {post.title}
          </h2>
          {post.description && (
            <p className={cn("mt-3 text-sm leading-relaxed text-muted-foreground", featured ? "line-clamp-4 md:text-base" : "line-clamp-3")}>
              {post.description}
            </p>
          )}
          <div className="mt-auto flex items-center justify-between gap-4 pt-8">
            {authors.length ? <AuthorAvatars authors={authors} /> : <span />}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border transition-colors group-hover/spot:border-brand-accent group-hover/spot:bg-brand-accent group-hover/spot:text-brand-accent-foreground">
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover/spot:rotate-45 motion-reduce:transition-none" />
            </span>
          </div>
        </div>
      </Link>
    </SpotlightCard>
  );
}
