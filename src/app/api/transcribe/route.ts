import { NextResponse } from "next/server";
import { extractBearerToken, verifyFirebaseIdToken } from "@/lib/firestore-rest";
import {
  parseFacebookUrl,
  parseTikTokUrl,
  parseXEmbedOrUrl,
  parseYouTubeUrl,
} from "@/lib/video";
import { polishTranscriptDraft } from "@/lib/youtube";

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseJson3Captions(raw: string): string {
  try {
    const data = JSON.parse(raw) as {
      events?: Array<{ segs?: Array<{ utf8?: string }> }>;
    };
    if (!Array.isArray(data.events)) return "";
    const words: string[] = [];
    for (const ev of data.events) {
      if (!Array.isArray(ev.segs)) continue;
      for (const seg of ev.segs) {
        if (seg.utf8) words.push(seg.utf8);
      }
    }
    return words.join("").replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

async function downloadCaptionTrackText(baseUrl: string): Promise<string> {
  // Try json3 first (cleanest word-by-word spoken text), then XML fallback
  try {
    const jsonUrl = baseUrl.includes("fmt=") ? baseUrl : `${baseUrl}&fmt=json3`;
    const jsonRes = await fetch(jsonUrl, { signal: AbortSignal.timeout(8000) });
    if (jsonRes.ok) {
      const jsonText = parseJson3Captions(await jsonRes.text());
      if (jsonText.length > 25) return polishTranscriptDraft(jsonText);
    }
  } catch {
    // fallback below
  }

  try {
    const xmlRes = await fetch(baseUrl, { signal: AbortSignal.timeout(8000) });
    if (xmlRes.ok) {
      const xml = await xmlRes.text();
      const lines = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
        .map((m) => decodeXmlEntities(m[1]))
        .filter(Boolean);
      if (lines.length > 0) return polishTranscriptDraft(lines.join(" "));
    }
  } catch {
    // fallback below
  }
  return "";
}

async function fetchYouTubeSpokenCaptions(videoId: string): Promise<string> {
  // Strategy 1: YouTube Innertube player API (bypasses watch-page bot gating reliably)
  try {
    const innertube = await fetch(
      "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip",
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: "ANDROID",
              clientVersion: "19.09.37",
              androidSdkVersion: 30,
              hl: "en",
              gl: "US",
            },
          },
          videoId,
        }),
        signal: AbortSignal.timeout(9000),
      }
    );

    if (innertube.ok) {
      const payload = (await innertube.json()) as {
        captions?: {
          playerCaptionsTracklistRenderer?: {
            captionTracks?: Array<{ baseUrl?: string; languageCode?: string; kind?: string }>;
          };
        };
      };
      const tracks =
        payload.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      if (tracks.length > 0) {
        const picked =
          tracks.find((t) => t.languageCode?.startsWith("en") && t.kind !== "asr") ||
          tracks.find((t) => t.languageCode?.startsWith("en")) ||
          tracks[0];
        if (picked?.baseUrl) {
          const spoken = await downloadCaptionTrackText(picked.baseUrl);
          if (spoken) return spoken;
        }
      }
    }
  } catch {
    // continue to HTML fallback
  }

  // Strategy 2: Watch page HTML captionTracks regex
  try {
    const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!pageRes.ok) return "";
    const html = await pageRes.text();
    const match = html.match(/"captionTracks":(\[.*?\])/);
    if (!match) return "";
    const tracks = JSON.parse(match[1]) as Array<{ baseUrl: string; languageCode: string }>;
    const preferred =
      tracks.find((t) => t.languageCode?.startsWith("en")) || tracks[0];
    if (!preferred?.baseUrl) return "";
    return await downloadCaptionTrackText(preferred.baseUrl);
  } catch {
    return "";
  }
}

async function fetchTikTokMedia(url: string) {
  const result = { caption: "", mediaUrl: "", thumbnail: "" };

  // Resolve direct video/audio URL via public no-watermark resolver (free, no key)
  try {
    const res = await fetch(
      `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        code?: number;
        data?: {
          title?: string;
          play?: string;
          wmplay?: string;
          music?: string;
          cover?: string;
          origin_cover?: string;
        };
      };
      if (json.code === 0 && json.data) {
        result.caption = json.data.title?.trim() || "";
        // Prefer full video audio (`play`), fallback to watermarked/music track
        result.mediaUrl = json.data.play || json.data.wmplay || json.data.music || "";
        result.thumbnail = json.data.cover || json.data.origin_cover || "";
      }
    }
  } catch {
    // fallback to oEmbed caption below
  }

  if (!result.caption || !result.thumbnail) {
    try {
      const oembed = await fetch(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (oembed.ok) {
        const data = (await oembed.json()) as {
          title?: string;
          thumbnail_url?: string;
        };
        if (!result.caption && data.title) result.caption = data.title;
        if (!result.thumbnail && data.thumbnail_url) result.thumbnail = data.thumbnail_url;
      }
    } catch {
      // ignore
    }
  }

  return result;
}

async function fetchXMedia(tweetUrl: string) {
  const result = { caption: "", mediaUrl: "", thumbnail: "" };
  const parsed = parseXEmbedOrUrl(tweetUrl);
  const tweetId = parsed?.tweetId;

  if (tweetId) {
    const userMatch = tweetUrl.match(/(?:x\.com|twitter\.com)\/([^/?#]+)\/status/i);
    const user = userMatch?.[1] || "i";

    // Strategy 1: FxTwitter API (free JSON metadata + direct MP4 URL)
    try {
      const fx = await fetch(`https://api.fxtwitter.com/${user}/status/${tweetId}`, {
        signal: AbortSignal.timeout(9000),
      });
      if (fx.ok) {
        const json = (await fx.json()) as {
          tweet?: {
            text?: string;
            media?: {
              videos?: Array<{ url?: string; thumbnail_url?: string }>;
            };
          };
        };
        if (json.tweet) {
          result.caption = json.tweet.text?.trim() || "";
          const vid = json.tweet.media?.videos?.[0];
          if (vid?.url) result.mediaUrl = vid.url;
          if (vid?.thumbnail_url) result.thumbnail = vid.thumbnail_url;
        }
      }
    } catch {
      // fallback below
    }

    // Strategy 2: VxTwitter fallback
    if (!result.mediaUrl) {
      try {
        const vx = await fetch(`https://api.vxtwitter.com/${user}/status/${tweetId}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (vx.ok) {
          const json = (await vx.json()) as {
            text?: string;
            media_extended?: Array<{ type?: string; url?: string; thumbnail_url?: string }>;
          };
          if (!result.caption && json.text) result.caption = json.text.trim();
          const vid = json.media_extended?.find((m) => m.type === "video");
          if (vid?.url) result.mediaUrl = vid.url;
          if (!result.thumbnail && vid?.thumbnail_url) result.thumbnail = vid.thumbnail_url;
        }
      } catch {
        // fallback to publish oEmbed
      }
    }
  }

  if (!result.caption) {
    try {
      const oembed = await fetch(
        `https://publish.twitter.com/oembed?url=${encodeURIComponent(tweetUrl)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (oembed.ok) {
        const data = (await oembed.json()) as { html?: string };
        const clean = decodeXmlEntities(data.html || "");
        if (clean) result.caption = clean;
      }
    } catch {
      // ignore
    }
  }

  return result;
}

async function fetchFacebookMedia(fbUrl: string) {
  const result = { caption: "", mediaUrl: "", thumbnail: "" };
  try {
    const res = await fetch(fbUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return result;
    const html = await res.text();
    const decodeFbUrl = (u: string) =>
      u.replace(/\\\//g, "/").replace(/\\u0025/g, "%");

    const hd = html.match(/"browser_native_hd_url":"([^"]+)"/);
    const sd = html.match(/"browser_native_sd_url":"([^"]+)"/);
    const playable = html.match(/"playable_url":"([^"]+)"/);
    const rawMedia = hd?.[1] || sd?.[1] || playable?.[1];
    if (rawMedia) result.mediaUrl = decodeFbUrl(rawMedia);

    const ogDesc = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);
    if (ogDesc?.[1]) result.caption = decodeXmlEntities(ogDesc[1]);
    const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
    if (ogImg?.[1]) result.thumbnail = decodeXmlEntities(ogImg[1]);
  } catch {
    // Facebook pages may block datacenter scrapers; client can upload downloaded clip
  }
  return result;
}

async function runOptionalServerWhisper(mediaUrl: string): Promise<string> {
  const groqKey = process.env.GROQ_API_KEY;
  const hfToken = process.env.HF_TOKEN;
  if (!groqKey && !hfToken) return "";

  try {
    const mediaRes = await fetch(mediaUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!mediaRes.ok) return "";
    const bytes = await mediaRes.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > 24 * 1024 * 1024) return "";

    if (groqKey) {
      const form = new FormData();
      form.append("file", new Blob([bytes], { type: "video/mp4" }), "kombo-clip.mp4");
      form.append("model", "whisper-large-v3-turbo");
      form.append("response_format", "text");
      form.append("language", "en");
      const groqRes = await fetch(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}` },
          body: form,
          signal: AbortSignal.timeout(25000),
        }
      );
      if (groqRes.ok) {
        const text = (await groqRes.text()).trim();
        if (text) return polishTranscriptDraft(text);
      }
    }

    if (hfToken) {
      const hfRes = await fetch(
        "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3-turbo",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfToken}`,
            "Content-Type": "audio/mpeg",
          },
          body: bytes,
          signal: AbortSignal.timeout(25000),
        }
      );
      if (hfRes.ok) {
        const json = (await hfRes.json()) as { text?: string };
        if (json.text?.trim()) return polishTranscriptDraft(json.text);
      }
    }
  } catch {
    // Fallback smoothly to in-browser Whisper
  }
  return "";
}

export async function POST(request: Request) {
  const idToken = extractBearerToken(request);
  if (!idToken) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const user = await verifyFirebaseIdToken(idToken);
  if (!user) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }

  let body: {
    youtubeUrl?: string;
    tiktokUrl?: string;
    xInput?: string;
    facebookUrl?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let spokenTranscript = "";
  let postCaption = "";
  let directMediaUrl = "";
  let suggestedThumbnail = "";
  let usedServerWhisper = false;
  let sourceLabel = "";

  // 1. Try YouTube full spoken captions first if linked
  if (body.youtubeUrl) {
    const yt = parseYouTubeUrl(body.youtubeUrl);
    if (yt) {
      suggestedThumbnail = yt.thumbnailUrl;
      const ytTranscript = await fetchYouTubeSpokenCaptions(yt.videoId);
      if (ytTranscript) {
        spokenTranscript = ytTranscript;
        sourceLabel = "YouTube spoken captions";
      }
    }
  }

  // 2. Resolve TikTok video/audio stream + caption
  if (body.tiktokUrl) {
    const tt = parseTikTokUrl(body.tiktokUrl);
    if (tt) {
      const fetched = await fetchTikTokMedia(tt.watchUrl);
      if (fetched.caption) postCaption = fetched.caption;
      if (fetched.thumbnail && !suggestedThumbnail) suggestedThumbnail = fetched.thumbnail;
      if (fetched.mediaUrl && !directMediaUrl) {
        directMediaUrl = fetched.mediaUrl;
        if (!sourceLabel) sourceLabel = "TikTok video audio";
      }
    }
  }

  // 3. Resolve X video/audio stream + tweet text
  if (body.xInput) {
    const x = parseXEmbedOrUrl(body.xInput);
    if (x) {
      const fetched = await fetchXMedia(x.watchUrl);
      if (fetched.caption) {
        postCaption = postCaption ? `${postCaption}\n\n${fetched.caption}` : fetched.caption;
      }
      if (fetched.thumbnail && !suggestedThumbnail) suggestedThumbnail = fetched.thumbnail;
      if (fetched.mediaUrl && !directMediaUrl) {
        directMediaUrl = fetched.mediaUrl;
        if (!sourceLabel) sourceLabel = "X video audio";
      }
    }
  }

  // 4. Resolve Facebook video stream if public
  if (body.facebookUrl) {
    const fb = parseFacebookUrl(body.facebookUrl);
    if (fb) {
      const fetched = await fetchFacebookMedia(fb.watchUrl);
      if (fetched.caption) {
        postCaption = postCaption ? `${postCaption}\n\n${fetched.caption}` : fetched.caption;
      }
      if (fetched.thumbnail && !suggestedThumbnail) suggestedThumbnail = fetched.thumbnail;
      if (fetched.mediaUrl && !directMediaUrl) {
        directMediaUrl = fetched.mediaUrl;
        if (!sourceLabel) sourceLabel = "Facebook video audio";
      }
    }
  }

  // 5. If no YouTube spoken captions yet but we found a direct MP4/MP3 stream, try fast server Whisper if configured
  if (!spokenTranscript && directMediaUrl) {
    const whisperText = await runOptionalServerWhisper(directMediaUrl);
    if (whisperText) {
      spokenTranscript = whisperText;
      usedServerWhisper = true;
    }
  }

  const proxyMediaUrl = directMediaUrl
    ? `/api/media-proxy?url=${encodeURIComponent(directMediaUrl)}`
    : "";

  let note = "";
  if (spokenTranscript) {
    note = usedServerWhisper
      ? `Transcribed everything spoken in the ${sourceLabel || "video"} using Whisper.`
      : `Extracted full spoken transcript from ${sourceLabel || "video captions"}.`;
  } else if (proxyMediaUrl) {
    note = `Resolved ${sourceLabel || "video"} stream — running free in-browser Whisper AI to transcribe every word Kombo said...`;
  } else if (postCaption) {
    note =
      "Loaded the post caption, but the direct video stream is locked by that platform. Upload the clip or use Mic Dictate to transcribe Kombo's full speech.";
  } else {
    note =
      "Could not pull a direct video stream from that URL (some X/Facebook/Instagram clips are login-gated). Download the clip and use 'Upload Video/Audio (Free Whisper AI)' or 'Live Mic Dictate'.";
  }

  return NextResponse.json({
    spokenTranscript,
    transcript: spokenTranscript,
    postCaption,
    directMediaUrl,
    proxyMediaUrl,
    suggestedThumbnail,
    usedServerWhisper,
    note,
  });
}
