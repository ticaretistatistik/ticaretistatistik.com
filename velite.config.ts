import { defineConfig, s } from "velite";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";

export default defineConfig({
  root: ".",
  output: {
    data: ".velite",
    assets: "public/static",
    base: "/static/",
    name: "[name]-[hash:6].[ext]",
    clean: true,
  },
  collections: {
    docs: {
      name: "Doc",
      pattern: "docs/**/*.{md,mdx}",
      schema: s.object({
        title: s.string(),
        description: s.string().optional(),
        slug: s.path(),
        sidebar_position: s.number().optional().default(99),
        content: s.mdx(),
        toc: s.toc(),
      }).transform((data) => {
        const cleanSlug = data.slug.replace(/^docs\//, '').replace(/^docs$/, 'index');
        return {
          ...data,
          slug: cleanSlug,
          permalink: cleanSlug === 'index' ? '/docs' : `/docs/${cleanSlug}`,
        };
      }),
    },
    blog: {
      name: "Post",
      pattern: "blog/**/*.{md,mdx}",
      schema: s.object({
        title: s.string(),
        description: s.string().optional(),
        slug: s.path(),
        date: s.isodate().optional(),
        cover: s.image().optional(),
        authors: s.array(s.string()).optional(),
        tags: s.array(s.string()).optional(),
        content: s.mdx(),
      }).transform((data) => {
        const cleanSlug = data.slug.replace(/^blog\//, '').replace(/^blog$/, 'index');
        
        let date = data.date;
        const match = cleanSlug.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
        if (!date && match) {
          date = new Date(match[1]).toISOString();
        }

        return {
          ...data,
          date,
          slug: cleanSlug,
          permalink: cleanSlug === 'index' ? '/blog' : `/blog/${cleanSlug}`,
        };
      }),
    },

    // Veri ve Gelişim Birimi projeleri ve anketleri — projeler/<ad>/index.mdx
    projects: {
      name: "Project",
      pattern: "projeler/**/*.{md,mdx}",
      schema: s
        .object({
          title: s.string(),
          summary: s.string(),
          type: s.enum(["proje", "anket"]),
          // proje: planlaniyor | devam-ediyor | yayinda | bakimda | tamamlandi
          // anket: acik | kapali | sonuclandi
          status: s.enum(["planlaniyor", "devam-ediyor", "yayinda", "bakimda", "tamamlandi", "acik", "kapali", "sonuclandi"]),
          date: s.isodate(),
          endDate: s.isodate().optional(),
          cover: s.image().optional(),
          tags: s.array(s.string()).default([]),
          authors: s.array(s.string()).default([]),
          links: s.array(s.object({ label: s.string(), url: s.string() })).default([]),
          survey: s
            .object({
              formUrl: s.string().optional(),
              duration: s.number().optional(),
              questions: s.number().optional(),
              participants: s.number().optional(),
            })
            .optional(),
          results: s
            .array(
              s.object({
                question: s.string(),
                note: s.string().optional(),
                unit: s.enum(["%", "kişi"]).default("%"),
                items: s.array(s.object({ label: s.string(), value: s.number() })),
              }),
            )
            .default([]),
          draft: s.boolean().default(false),
          slug: s.path(),
          content: s.mdx(),
        })
        .transform((data) => {
          const cleanSlug = data.slug.replace(/^projeler\//, "");
          return { ...data, slug: cleanSlug, permalink: `/projeler/${cleanSlug}` };
        }),
    },

    archive: {
      name: "ArchiveEvent",
      pattern: "archive/**/*.{md,mdx}",
      schema: s.object({
        title: s.string(),
        date: s.isodate(),
        description: s.string(),
        cover: s.image().optional(),
        gallery: s.array(s.image()).optional(),
        slug: s.path(),
        content: s.mdx(),
      }).transform((data) => {
        const cleanSlug = data.slug.replace(/^archive\//, '');
        return {
          ...data,
          slug: cleanSlug,
          permalink: `/arsiv/${cleanSlug}`,
        };
      }),
    }
  },
  mdx: {
    rehypePlugins: [
      rehypeSlug,
      [
        rehypePrettyCode,
        {
          theme: "github-dark-dimmed",
          keepBackground: false,
        },
      ],
    ],
  },
});
