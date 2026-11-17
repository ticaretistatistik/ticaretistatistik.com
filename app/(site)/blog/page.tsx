import type { Metadata } from "next";
import { PostCard } from "@/components/blog/post-card";
import { Eyebrow } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { getBlogAuthors, getPublishedPosts } from "@/lib/blog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Blog",
  description: "İstatistik ve veri bilimi üzerine yazılar, rehberler ve topluluk duyuruları.",
};

export default async function BlogIndexPage() {
  const [posts, authors] = await Promise.all([getPublishedPosts(), getBlogAuthors()]);
  const authorsOf = (keys: string[]) => keys.map((key) => authors[key]).filter(Boolean);
  const [featured, ...rest] = posts;

  return (
    <div className="flex flex-col bg-background">
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div className="container-custom pb-12 pt-12 md:pb-16 md:pt-20">
          <Eyebrow className="animate-fade-up">Blog</Eyebrow>
          <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
            Yazılar ve duyurular.
          </h1>
          <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
            İstatistik, veri bilimi ve yapay zekâ üzerine teknik yazılar; topluluğumuzdan duyurular ve etkinlik notları.
          </p>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="container-custom py-14 md:py-20">
          {featured ? (
            <div className="space-y-4 lg:space-y-5">
              <Reveal>
                <PostCard post={featured} authors={authorsOf(featured.authorKeys)} featured />
              </Reveal>
              {rest.length > 0 && (
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                  {rest.map((post, index) => (
                    <li key={post.slug}>
                      <Reveal delay={(index % 3) * 80} className="h-full">
                        <PostCard post={post} authors={authorsOf(post.authorKeys)} />
                      </Reveal>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
              <p className="text-muted-foreground">Henüz yayınlanmış bir yazı yok.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
