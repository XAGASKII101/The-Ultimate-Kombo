/**
 * Pure Markdown text utilities shared across server storage and React article rendering.
 */

export function stripMarkdownForPlainText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function splitArticleBlocks(rawText: string): string[] {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let buffer: string[] = [];
  let listMode: "ul" | "ol" | "quote" | null = null;

  const flush = () => {
    if (buffer.length > 0) {
      blocks.push(buffer.join("\n").trim());
      buffer = [];
    }
    listMode = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flush();
      continue;
    }

    if (/^#{1,3}\s+/.test(trimmed) || /^---+$/.test(trimmed)) {
      flush();
      blocks.push(trimmed);
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      if (listMode !== "quote") flush();
      listMode = "quote";
      buffer.push(trimmed);
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      if (listMode !== "ul") flush();
      listMode = "ul";
      buffer.push(trimmed);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      if (listMode !== "ol") flush();
      listMode = "ol";
      buffer.push(trimmed);
      continue;
    }

    if (listMode !== null) {
      flush();
    }
    buffer.push(trimmed);
  }

  flush();
  return blocks.filter(Boolean);
}
