import React from "react";
import { splitArticleBlocks, stripMarkdownForPlainText } from "@/lib/markdown";

export { splitArticleBlocks, stripMarkdownForPlainText };

/**
 * Renders inline Markdown: ***bold italic***, **bold**, __bold__, *italic*, _italic_,
 * `code`, and [text](https://url) safely as React nodes without raw HTML injection.
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*\*[^*]+?\*\*\*|\*\*[^*]+?\*\*|__[^_]+?__|\*[^*\n]+?\*|_[^_\n]+?_|`[^`\n]+?`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const k = `tok-${keyCounter++}`;

    if (token.startsWith("***") && token.endsWith("***")) {
      parts.push(
        <strong key={k} className="font-bold italic text-[#0d0d0f]">
          {token.slice(3, -3)}
        </strong>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      parts.push(
        <strong key={k} className="font-bold text-[#0d0d0f]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      parts.push(
        <em key={k} className="italic text-[#18181b]">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={k}
          className="rounded bg-[#f3eeff] px-1.5 py-0.5 font-mono text-[0.9em] text-[#6d28d9]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (linkMatch) {
        parts.push(
          <a
            key={k}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#7c3aed] underline decoration-[#7c3aed]/40 underline-offset-2 hover:text-[#6d28d9]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    } else {
      parts.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [text];
}

interface RichArticleBodyProps {
  paragraphs: string[];
}

export function RichArticleBody({ paragraphs }: RichArticleBodyProps) {
  // Re-normalize through splitArticleBlocks so older stored articles with single-newline headings also render cleanly
  const normalizedBlocks = paragraphs.flatMap((block) => splitArticleBlocks(block));

  return (
    <div className="min-w-0 max-w-full space-y-5 text-base leading-[1.82] text-[#27272a] break-words [overflow-wrap:anywhere]">
      {normalizedBlocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (/^---+$/.test(trimmed)) {
          return <hr key={idx} className="my-6 border-dashed border-[#d8d8e0]" />;
        }

        if (trimmed.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="font-display pt-2 text-lg font-bold leading-snug text-[#0d0d0f] sm:text-xl"
            >
              {renderInlineTokens(trimmed.slice(4).trim())}
            </h3>
          );
        }

        if (trimmed.startsWith("## ")) {
          return (
            <h2
              key={idx}
              className="font-display border-l-4 border-[#7c3aed] pl-3.5 pt-1 text-xl font-bold leading-snug text-[#0d0d0f] sm:text-2xl"
            >
              {renderInlineTokens(trimmed.slice(3).trim())}
            </h2>
          );
        }

        if (trimmed.startsWith("# ")) {
          return (
            <h2
              key={idx}
              className="font-display pt-2 text-2xl font-bold leading-tight text-[#0d0d0f]"
            >
              {renderInlineTokens(trimmed.slice(2).trim())}
            </h2>
          );
        }

        if (/^>\s?/.test(trimmed)) {
          const quoteText = trimmed
            .split("\n")
            .map((l) => l.replace(/^>\s?/, "").trim())
            .join(" ");
          return (
            <blockquote
              key={idx}
              className="rounded-r-lg border-l-4 border-[#7c3aed] bg-[#f6f6f8] px-4 py-3.5 text-justify text-[15px] italic leading-relaxed text-[#27272a] [hyphens:auto] [text-align-last:left]"
            >
              {renderInlineTokens(quoteText)}
            </blockquote>
          );
        }

        const blockLines = trimmed.split("\n").map((l) => l.trim());
        if (blockLines.every((l) => /^[-*+]\s+/.test(l))) {
          return (
            <ul
              key={idx}
              className="list-disc space-y-2 pl-5 text-justify marker:text-[#7c3aed] [hyphens:auto] [text-align-last:left]"
            >
              {blockLines.map((item, liIdx) => (
                <li key={liIdx}>
                  {renderInlineTokens(item.replace(/^[-*+]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        if (blockLines.every((l) => /^\d+\.\s+/.test(l))) {
          return (
            <ol
              key={idx}
              className="list-decimal space-y-2 pl-5 text-justify marker:font-semibold marker:text-[#7c3aed] [hyphens:auto] [text-align-last:left]"
            >
              {blockLines.map((item, liIdx) => (
                <li key={liIdx}>
                  {renderInlineTokens(item.replace(/^\d+\.\s+/, ""))}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="text-justify leading-[1.82] [hyphens:auto] [text-align-last:left]">
            {renderInlineTokens(trimmed.replace(/\n+/g, " "))}
          </p>
        );
      })}
    </div>
  );
}
