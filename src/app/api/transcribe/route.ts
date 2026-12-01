import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { parseTikTokUrl, parseXEmbedOrUrl, parseYouTubeUrl } from "@/lib/video";

function decodeEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

async function fetchYouTubeCaptions(videoId: string): Promise<string> {
  const watchRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
    signal: AbortSignal.timeout(7000),
  });
  if (!watchRes.ok) return "";
  const html = await watchRes.text();

  const tracksMatch = html.match(/"captionTracks"\s*:\s*(\[[\s\S]*?\])/);
  if (!tracksMatch) return "";

  const tracks = JSON.parse(tracksMatch[1]) as Array<{
    baseUrl?: string;
    languageCode?: string;
  }>;
  if (!Array.isArray(tracks) || tracks.length === 0) return "";

  const chosen =
    tracks.find((t) => t.languageCode?.startsWith("en")) || tracks[0];
  if (!chosen?.baseUrl) return "";

  const capRes = await fetch(chosen.baseUrl, {
    signal: AbortSignal.timeout(6000),
  });
  if (!capRes.ok) return "";
  const xml = await capRes.text();

  const lines = Array.from(xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g))
    .map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, " ")).trim())
    .filter(Boolean);

  return lines.join(" ").replace(/\s{2,}/g, " ").trim();
}

async function fetchTikTokCaption(url: string): Promise<{ text: string; thumbnailUrl?: string }> {
  try {
    const res = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return { text: "" };
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    const parts: string[] = [];
    if (data.author_name) parts.push(`Creator: ${data.author_name}`);
    if (data.title) parts.push(data.title);
    return {
      text: parts.join(" — "),
      thumbnailUrl: data.thumbnail_url,
    };
  } catch {
    return { text: "" };
  }
}

async function fetchXCaption(url: string, embedHtml?: string): Promise<string> {
  if (embedHtml) {
    const pMatch = embedHtml.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    if (pMatch) {
      return decodeEntities(pMatch[1].replace(/<[^>]+>/g, " "))
        .replace(/\s{2,}/g, " ")
        .trim();
    }
  }
  try {
    const res = await fetch(
      `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return "";
    const data = (await res.json()) as { html?: string; author_name?: string };
    if (data.html) {
      const pMatch = data.html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      if (pMatch) {
        return decodeEntities(pMatch[1].replace(/<[^>]+>/g, " "))
          .replace(/\s{2,}/g, " ")
          .trim();
      }
    }
    return "";
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { error: "Admin Firebase sign-in required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const yt = body.youtubeUrl ? parseYouTubeUrl(String(body.youtubeUrl)) : null;
    const tt = body.tiktokUrl ? parseTikTokUrl(String(body.tiktokUrl)) : null;
    const xp = body.xInput ? parseXEmbedOrUrl(String(body.xInput)) : null;

    if (!yt && !tt && !xp) {
      return NextResponse.json(
        { error: "Enter a YouTube, TikTok, or X link first to extract captions or transcript." },
        { status: 400 }
      );
    }

    const segments: string[] = [];
    const sourcesUsed: string[] = [];
    let suggestedThumbnail: string | undefined;

    if (yt) {
      const ytText = await fetchYouTubeCaptions(yt.videoId).catch(() => "");
      if (ytText) {
        segments.push(ytText);
        sourcesUsed.push("YouTube Captions");
      }
    }

    if (tt) {
      const ttData = await fetchTikTokCaption(tt.watchUrl);
      if (ttData.text) {
        segments.push(ttData.text);
        sourcesUsed.push("TikTok oEmbed");
      }
      if (ttData.thumbnailUrl) {
        suggestedThumbnail = ttData.thumbnailUrl;
      }
    }

    if (xp) {
      const xText = await fetchXCaption(xp.watchUrl, xp.embedHtml);
      if (xText) {
        segments.push(xText);
        sourcesUsed.push("X Post");
      }
    }

    const transcript = segments.join("\n\n").trim();
    return NextResponse.json({
      transcript,
      sourcesUsed,
      suggestedThumbnail,
      note: transcript
        ? `Extracted text from ${sourcesUsed.join(" + ")}. You can also add spoken voice notes via Live Mic Dictation before generating your 6–15 min AI article.`
        : "No public closed captions exposed on this clip. Play the video and click Live Mic Dictate or paste Kombo's talking points below.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not extract transcript";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
