import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock } from "lucide-react";
import { formatPostDate, PostCard } from "@/components/blog/post-card";
import { Markdown } from "@/components/markdown/markdown";
import { PROSE_CLASS } from "@/components/markdown/markdown-components";
import { getBlogAuthors, getPublishedPost, getPublishedPosts, readingMinutes } from "@/lib/blog";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

interface Props {
  params: Promise<{ slug: string[] }>;
}

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: [post.slug] }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const post = await getPublishedPost(params.slug.join("/"));
  if (!post) return {};
  return {
    title: post.title,
    description: post.description ?? undefined,
    openGraph: {
      title: post.title,
      description: post.description ?? undefined,
      type: "article",
      publishedTime: post.publishedAt,
      images: post.coverUrl ? [post.coverUrl] : undefined,
    },
  };
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default async function PostPage(props: Props) {
  const params = await props.params;
  const slug = params.slug.join("/");
  const [post, authors, allPosts] = await Promise.all([getPublishedPost(slug), getBlogAuthors(), getPublishedPosts()]);
  if (!post) notFound();

  const postAuthors = post.authorKeys.map((key) => authors[key]).filter(Boolean);
  // Özet ilk paragraftan üretildiyse başlıkta tekrar göstermeyelim
  const descriptionKey = post.description?.replace(/…$/, "").slice(0, 80) ?? "";
  const showDescription = Boolean(post.description) && !post.content.slice(0, 600).replace(/[*_`]/g, "").includes(descriptionKey);
  const others = allPosts.filter((other) => other.slug !== post.slug).slice(0, 2);

  return (
    <article className="flex flex-col bg-background">
      <header className="relative isolate overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-16">
          <Link
            href="/blog"
            className={cn("group inline-flex items-center gap-2 rounded-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", focusRing)}
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
            Tüm yazılar
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {readingMinutes(post.content)} dk okuma
            </span>
          </div>

          <h1 className="mt-5 font-serif text-[clamp(2.25rem,5vw,3.5rem)] font-normal leading-[1.08] tracking-[-0.02em] text-foreground">
            {post.title}
          </h1>
          {showDescription && <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{post.description}</p>}

          {post.tags.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  #{tag}
                </li>
              ))}
            </ul>
          )}

          {postAuthors.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-4">
              {postAuthors.map((author) => {
                const body = (
                  <>
                    <img
                      src={author.imageUrl ?? "/img/icon-192.png"}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-full border border-border bg-muted object-cover"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{author.name}</span>
                      {author.title && <span className="block text-xs text-muted-foreground">{author.title}</span>}
                    </span>
                  </>
                );
                return (
                  <li key={author.key}>
                    {author.url ? (
                      <a href={author.url} target="_blank" rel="noopener noreferrer" className={cn("flex items-center gap-3 rounded-xl", focusRing)}>
                        {body}
                        <span className="sr-only">(yeni sekmede açılır)</span>
                      </a>
                    ) : (
                      <span className="flex items-center gap-3">{body}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 md:py-16">
        {post.coverUrl && (
          <img src={post.coverUrl} alt="" className="mb-12 max-h-[32rem] w-full rounded-2xl border border-border object-cover" />
        )}
        <div className={PROSE_CLASS}>
          <Markdown content={post.content} />
        </div>
      </div>

      {others.length > 0 && (
        <section className="border-t border-border bg-card/40">
          <div className="container-custom py-14 md:py-20">
            <h2 className="mb-8 font-serif text-3xl font-normal text-foreground">Diğer yazılar</h2>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
              {others.map((other) => (
                <li key={other.slug}>
                  <PostCard post={other} authors={other.authorKeys.map((key) => authors[key]).filter(Boolean)} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
