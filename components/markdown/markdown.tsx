import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import { markdownComponents } from "./markdown-components";

/**
 * Sunucuda Markdown → HTML: GFM tablolar/listeler, başlık bağlantıları ve kod
 * vurgulama (rehype-pretty-code, dokümanlarla aynı tema).
 */
export async function Markdown({ content }: { content: string }) {
  // MarkdownAsync bir async bileşen; React 18 tipleriyle uyum için fonksiyon olarak çağrılıyor.
  return MarkdownAsync({
    children: content,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug, [rehypePrettyCode, { theme: "github-dark-dimmed", keepBackground: false }]],
    components: markdownComponents,
  });
}
