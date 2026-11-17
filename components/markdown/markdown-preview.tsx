"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { markdownComponents, PROSE_CLASS } from "./markdown-components";

/** Paneldeki canlı önizleme (kod vurgulama olmadan, anında güncellenir). */
export function MarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-sm text-muted-foreground">Önizlenecek içerik yok. &ldquo;Yaz&rdquo; sekmesinde Markdown yazmaya başla.</p>;
  }
  return (
    <div className={PROSE_CLASS}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
