import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";

/**
 * Görsel + isteğe bağlı bağlantı. Markdown'da `[![açıklama](görsel)](adres)` biçimi
 * (ör. dergi kapağının PDF'e gitmesi) Tiptap'in varsayılan okuyucusunda bağlantıyı
 * kaybediyor; bağlantıyı görselin kendi özelliği olarak taşıyoruz.
 */
export const LinkedImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      href: {
        default: null,
        parseHTML: (element: HTMLElement) => element.closest("a")?.getAttribute("href") ?? null,
        // Düzenleyicide tıklanabilir bağlantı yerine işaret olarak gösterilir
        renderHTML: (attributes: { href?: string | null }) => (attributes.href ? { "data-href": attributes.href } : {}),
      },
    };
  },

  renderMarkdown: (node) => {
    const { src = "", alt = "", title = "", href = null } = (node.attrs ?? {}) as { src?: string; alt?: string; title?: string; href?: string | null };
    const image = title ? `![${alt ?? ""}](${src} "${title}")` : `![${alt ?? ""}](${src})`;
    return href ? `[${image}](${href})` : image;
  },
});

/** Bağlantının içinde yalnızca bir görsel varsa onu bağlantılı görsel olarak okur. */
export const MarkdownLink = Link.extend({
  parseMarkdown: (token, helpers) => {
    const children = (token.tokens ?? []).filter((child) => !(child.type === "text" && !String(child.text ?? "").trim()));
    if (children.length === 1 && children[0].type === "image") {
      const image = children[0];
      return helpers.createNode("image", { src: image.href, alt: image.text, title: image.title ?? null, href: token.href });
    }
    return helpers.applyMark("link", helpers.parseInline(token.tokens ?? []), { href: token.href, title: token.title || null });
  },
});
