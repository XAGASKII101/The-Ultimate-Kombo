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
    .replace(/\[(?:♪+|Music|Applause|Laughter)\]/gi, " ")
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
    return words
      .join("")
      .replace(/\[(?:♪+|Music|Applause|Laughter)\]/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return "";
  }
}

function extractXmlCaptionLines(xml: string): string {
  // YouTube timedtext format="3" uses <p ...><s>word</s></p>; legacy uses <text ...>...</text>
  const pMatches = [...xml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)]
    .map((m) => decodeXmlEntities(m[1]))
    .filter(Boolean);
  if (pMatches.length > 0) {
    return polishTranscriptDraft(pMatches.join(" "));
  }

  const textMatches = [...xml.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)]
    .map((m) => decodeXmlEntities(m[1]))
    .filter(Boolean);
  if (textMatches.length > 0) {
    return polishTranscriptDraft(textMatches.join(" "));
  }

  return "";
}

async function downloadCaptionTrackText(baseUrl: string): Promise<string> {
  // Try json3 first (cleanest word-by-word segments), then timedtext XML (<p> and <text>)
  try {
    const jsonUrl = baseUrl.includes("fmt=") ? baseUrl : `${baseUrl}&fmt=json3`;
    const jsonRes = await fetch(jsonUrl, { signal: AbortSignal.timeout(10000) });
    if (jsonRes.ok) {
      const rawJson = await jsonRes.text();
      if (rawJson.trim()) {
        const jsonText = parseJson3Captions(rawJson);
        if (jsonText.length > 15) return polishTranscriptDraft(jsonText);
      }
    }
  } catch {
    // fallback below
  }

  try {
    const xmlRes = await fetch(baseUrl, { signal: AbortSignal.timeout(10000) });
    if (xmlRes.ok) {
      const xml = await xmlRes.text();
      const extracted = extractXmlCaptionLines(xml);
      if (extracted.length > 15) return extracted;
    }
  } catch {
    // fallback below
  }
  return "";
}

function pickPreferredCaptionTrack(
  tracks: Array<{ baseUrl?: string; languageCode?: string; kind?: string }>
) {
  return (
    tracks.find((t) => t.languageCode?.startsWith("en") && t.kind !== "asr") ||
    tracks.find((t) => t.languageCode?.startsWith("en")) ||
    tracks[0]
  );
}

async function fetchYouTubeSpokenCaptions(videoId: string): Promise<string> {
  let innertubeKey = "";

  // Strategy 1: Direct ANDROID_VR Innertube call (returns unlocked timedtext URLs!)
  const tryInnertubeClient = async (key?: string) => {
    const endpoint = key
      ? `https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(key)}`
      : "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "com.google.android.apps.youtube.vr.oculus/1.56.21 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip",
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "ANDROID_VR",
            clientVersion: "1.56.21",
            androidSdkVersion: 32,
            hl: "en",
            gl: "US",
          },
        },
        videoId,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return "";
    const payload = (await res.json()) as {
      captions?: {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: Array<{ baseUrl?: string; languageCode?: string; kind?: string }>;
        };
      };
    };
    const tracks =
      payload.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    const picked = pickPreferredCaptionTrack(tracks);
    if (!picked?.baseUrl) return "";
    return await downloadCaptionTrackText(picked.baseUrl);
  };

  try {
    const direct = await tryInnertubeClient();
    if (direct) return direct;
  } catch {
    // continue to watch page HTML key extraction
  }

  // Strategy 2: Watch page HTML -> extract INNERTUBE_API_KEY + captionTracks
  try {
    const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(14000),
    });
    if (pageRes.ok) {
      const html = await pageRes.text();
      innertubeKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || "";

      if (innertubeKey) {
        const vrWithKey = await tryInnertubeClient(innertubeKey).catch(() => "");
        if (vrWithKey) return vrWithKey;
      }

      const match = html.match(/"captionTracks":(\[.*?\])/);
      if (match) {
        const tracks = JSON.parse(match[1]) as Array<{
          baseUrl: string;
          languageCode: string;
          kind?: string;
        }>;
        const preferred = pickPreferredCaptionTrack(tracks);
        if (preferred?.baseUrl) {
          const fromHtmlTrack = await downloadCaptionTrackText(preferred.baseUrl);
          if (fromHtmlTrack) return fromHtmlTrack;
        }
      }
    }
  } catch {
    // ignore
  }

  return "";
}

function normalizeTikWmUrl(raw?: string): string {
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return `https://www.tikwm.com${raw}`;
  return raw;
}

async function fetchTikTokMedia(url: string) {
  const result = { caption: "", mediaUrl: "", fallbackAudioUrl: "", thumbnail: "" };

  try {
    const res = await fetch(
      `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`,
      {
        headers: { "User-Agent": "KomboApp/1.0" },
        signal: AbortSignal.timeout(14000),
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        code?: number;
        data?: {
          title?: string;
          play?: string;
          hdplay?: string;
          wmplay?: string;
          music?: string;
          cover?: string;
          origin_cover?: string;
        };
      };
      if (json.code === 0 && json.data) {
        result.caption = json.data.title?.trim() || "";
        // Prefer standard `play` MP4 (faster to download/decode than huge `hdplay`), keep `music` MP3 as decode fallback
        result.mediaUrl = normalizeTikWmUrl(
          json.data.play || json.data.wmplay || json.data.hdplay || json.data.music
        );
        result.fallbackAudioUrl = normalizeTikWmUrl(json.data.music);
        result.thumbnail = normalizeTikWmUrl(json.data.cover || json.data.origin_cover);
      }
    }
  } catch {
    // fallback to oEmbed caption below
  }

  if (!result.caption || !result.thumbnail) {
    try {
      const oembed = await fetch(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
        {
          headers: { "User-Agent": "KomboApp/1.0" },
          signal: AbortSignal.timeout(8000),
        }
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

    // Strategy 1: FxTwitter API (requires non-default User-Agent)
    try {
      const fx = await fetch(`https://api.fxtwitter.com/${user}/status/${tweetId}`, {
        headers: { "User-Agent": "KomboApp/1.0" },
        signal: AbortSignal.timeout(12000),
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
          headers: { "User-Agent": "KomboApp/1.0" },
          signal: AbortSignal.timeout(10000),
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
        { signal: AbortSignal.timeout(8000) }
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
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return result;
    const html = await res.text();
    const decodeFbUrl = (u: string) =>
      u.replace(/\\\//g, "/").replace(/\\u0025/g, "%");

    const hd = html.match(/"browser_native_hd_url":"([^"]+)"/);
    const sd = html.match(/"browser_native_sd_url":"([^"]+)"/);
    const playable = html.match(/"playable_url":"([^"]+)"/);
    const rawMedia = sd?.[1] || hd?.[1] || playable?.[1];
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
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
        Referer: mediaUrl.includes("tiktok") ? "https://www.tiktok.com/" : "https://x.com/",
      },
      signal: AbortSignal.timeout(18000),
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
          signal: AbortSignal.timeout(28000),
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
          signal: AbortSignal.timeout(28000),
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
  let fallbackAudioUrl = "";
  let suggestedThumbnail = "";
  let usedServerWhisper = false;
  let sourceLabel = "";

  // 1. YouTube full spoken captions (ANDROID_VR + HTML json3/XML fallback)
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

  // 2. TikTok video/audio stream + caption
  if (body.tiktokUrl) {
    const tt = parseTikTokUrl(body.tiktokUrl);
    if (tt) {
      const fetched = await fetchTikTokMedia(tt.watchUrl);
      if (fetched.caption) postCaption = fetched.caption;
      if (fetched.thumbnail && !suggestedThumbnail) suggestedThumbnail = fetched.thumbnail;
      if (fetched.mediaUrl && !directMediaUrl) {
        directMediaUrl = fetched.mediaUrl;
        fallbackAudioUrl = fetched.fallbackAudioUrl;
        if (!sourceLabel) sourceLabel = "TikTok video audio";
      }
    }
  }

  // 3. X video/audio stream + tweet text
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

  // 4. Facebook video stream if public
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

  // 5. Try server Whisper if configured & direct stream available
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
  const fallbackProxyMediaUrl =
    fallbackAudioUrl && fallbackAudioUrl !== directMediaUrl
      ? `/api/media-proxy?url=${encodeURIComponent(fallbackAudioUrl)}`
      : "";

  let note = "";
  if (spokenTranscript) {
    note = usedServerWhisper
      ? `Transcribed everything spoken in the ${sourceLabel || "video"} using Whisper.`
      : `Extracted full word-for-word transcript from ${sourceLabel || "video captions"}.`;
  } else if (proxyMediaUrl) {
    note = `Resolved ${sourceLabel || "video"} stream — running free in-browser Whisper AI to transcribe every spoken word...`;
  } else if (postCaption) {
    note =
      "Loaded the post caption, but the raw video audio stream is locked by that platform. Upload the video file with 'Upload Video/Audio' or use Live Mic Dictate.";
  } else {
    note =
      "Could not pull the raw video stream from that URL (YouTube may have captions disabled or X/Facebook is gated). Upload the clip via 'Upload Video/Audio' or use 'Live Mic Dictate'.";
  }

  return NextResponse.json({
    spokenTranscript,
    transcript: spokenTranscript,
    postCaption,
    directMediaUrl,
    proxyMediaUrl,
    fallbackProxyMediaUrl,
    suggestedThumbnail,
    usedServerWhisper,
    note,
  });
}
