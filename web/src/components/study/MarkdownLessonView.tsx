"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

/**
 * Cleans GitHub-style alert prefixes ([!NOTE], [!CAUTION], [!IMPORTANT], [!TIP])
 * and strips decorative emojis from headings so grammar notes stay calm and readable.
 */
function preprocessMarkdown(raw: string): string {
  return raw
    .replace(/\[!(NOTE|TIP|IMPORTANT|CAUTION|WARNING)\]\s*/g, (_, tag: string) => {
      const labels: Record<string, string> = {
        NOTE: "**Ghi chú:** ",
        TIP: "**Mẹo học:** ",
        IMPORTANT: "**Lưu ý quan trọng:** ",
        CAUTION: "**Cảnh báo bẫy:** ",
        WARNING: "**Cảnh báo:** ",
      };
      return labels[tag] || "";
    })
    .replace(/[🎯📌⚠️❌✔️🌸📂🚀💡]/g, "");
}

export function MarkdownLessonView({ markdown }: { markdown: string }) {
  const cleaned = preprocessMarkdown(markdown);
  return (
    <article className="lesson-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false }]]}
      >
        {cleaned}
      </ReactMarkdown>
    </article>
  );
}
