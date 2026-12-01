export type { ParsedYouTube } from "./video";
export { parseYouTubeUrl } from "./video";

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 72);
}

/**
 * Cleans up raw spoken video transcripts by removing timestamps, filler stutters,
 * toning raw profanity into punchy editorial football wit, and splitting into clean paragraphs.
 */
export function polishTranscriptDraft(raw: string): string {
  if (!raw.trim()) return "";

  let cleaned = raw
    // Strip common transcript timestamps like [01:23] or 0:45
    .replace(/\[?\b\d{1,2}:\d{2}(?::\d{2})?\b\]?/g, "")
    // Strip [Music], [Applause], etc.
    .replace(/\[(music|applause|laughter|cheering)\]/gi, "")
    // Tone down raw filler/profanity into crisp editorial football banter
    .replace(/\bfuck(ing|ed|s)?\b/gi, "completely")
    .replace(/\bshit(ty)?\b/gi, "chaotic")
    .replace(/\bbullshit\b/gi, "absolute nonsense")
    .replace(/\bbitch(ing|es)?\b/gi, "complaining")
    .replace(/\b(bro|bruh|yo guys|listen guys)\b/gi, "")
    .replace(/\b(uh+|um+|like you know)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Capitalize first character of sentences
  cleaned = cleaned.replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase());

  // If user pasted one giant wall of text, split neatly every ~3 sentences
  const existingParagraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (existingParagraphs.length > 1) {
    return existingParagraphs.join("\n\n");
  }

  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
  const chunks: string[] = [];
  for (let i = 0; i < sentences.length; i += 3) {
    chunks.push(
      sentences
        .slice(i, i + 3)
        .map((s) => s.trim())
        .join(" ")
    );
  }
  return chunks.join("\n\n");
}
