import type { Components } from "react-markdown";

const isExternal = (href?: string) => Boolean(href && /^https?:\/\//.test(href));

/**
 * Markdown öğelerinin site stiliyle görüntülenmesi. Ham HTML kapalıdır
 * (react-markdown varsayılanı); bu sayede içerikten betik çalıştırılamaz.
 */
export const markdownComponents: Components = {
  a: ({ href, children, node: _node, ...props }) =>
    isExternal(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
        <span className="sr-only"> (yeni sekmede açılır)</span>
      </a>
    ) : (
      <a href={href} {...props}>
        {children}
      </a>
    ),
  img: ({ src, alt, node: _node, ...props }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" className="rounded-xl border border-border" {...props} />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  ),
};

export const PROSE_CLASS =
  "prose prose-zinc max-w-none dark:prose-invert md:prose-lg prose-headings:scroll-mt-24 prose-headings:font-semibold prose-headings:text-foreground prose-a:text-brand-accent prose-a:underline-offset-4 prose-blockquote:border-brand-accent prose-blockquote:not-italic prose-img:mx-auto prose-pre:rounded-xl";
