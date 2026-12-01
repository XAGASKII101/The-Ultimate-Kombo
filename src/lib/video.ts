import { VideoPlatform, VideoSources } from "./types";

export interface ParsedYouTube {
  videoId: string;
  embedUrl: string;
  thumbnailUrl: string;
  watchUrl: string;
}

export interface ParsedTikTok {
  videoId: string;
  watchUrl: string;
  embedUrl: string;
}

export interface ParsedXPost {
  tweetId: string;
  watchUrl: string;
  embedUrl: string;
  embedHtml?: string;
}

export interface ParsedFacebook {
  watchUrl: string;
  embedUrl: string;
}

export const PLATFORM_LABELS: Record<VideoPlatform, string> = {
  tiktok: "TikTok",
  x: "X (Twitter)",
  youtube: "YouTube",
  facebook: "Facebook",
};

export function parseYouTubeUrl(input: string): ParsedYouTube | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return buildYouTubeData(trimmed);
  }

  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    let videoId = "";

    if (url.hostname.includes("youtu.be")) {
      videoId = url.pathname.replace(/^\//, "").split("/")[0] || "";
    } else if (url.pathname.startsWith("/shorts/")) {
      videoId = url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    } else if (url.pathname.startsWith("/embed/")) {
      videoId = url.pathname.split("/embed/")[1]?.split("/")[0] || "";
    } else if (url.pathname.startsWith("/live/")) {
      videoId = url.pathname.split("/live/")[1]?.split("/")[0] || "";
    } else {
      videoId = url.searchParams.get("v") || "";
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return buildYouTubeData(videoId);
  } catch {
    return null;
  }
}

function buildYouTubeData(videoId: string): ParsedYouTube {
  return {
    videoId,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export function parseTikTokUrl(input: string): ParsedTikTok | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Extract cite/href if user pasted full TikTok embed blockquote HTML
  const citeMatch = trimmed.match(/(?:cite|href)=["'](https?:\/\/[^"']*tiktok\.com[^"']+)["']/i);
  const candidate = citeMatch ? citeMatch[1] : trimmed;

  const videoIdMatch = candidate.match(/\/(?:video|v)\/(\d{8,25})/i);
  if (videoIdMatch) {
    const videoId = videoIdMatch[1];
    const cleanUrl = candidate.split("?")[0];
    return {
      videoId,
      watchUrl: cleanUrl.startsWith("http")
        ? cleanUrl
        : `https://www.tiktok.com/@tiktok/video/${videoId}`,
      embedUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
    };
  }

  // Handle short vm.tiktok.com / vt.tiktok.com / t/ links
  try {
    const url = new URL(candidate.startsWith("http") ? candidate : `https://${candidate}`);
    if (url.hostname.includes("tiktok.com")) {
      return {
        videoId: "",
        watchUrl: url.toString(),
        embedUrl: "",
      };
    }
  } catch {
    return null;
  }

  return null;
}

export function parseXEmbedOrUrl(input: string): ParsedXPost | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Check if user pasted full <blockquote class="twitter-tweet"> embed HTML or a direct URL
  const statusMatches = Array.from(
    trimmed.matchAll(/https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/[a-zA-Z0-9_]+\/status\/(\d{6,25})/gi)
  );
  if (statusMatches.length > 0) {
    const lastMatch = statusMatches[statusMatches.length - 1];
    const watchUrl = lastMatch[0];
    const tweetId = lastMatch[1];
    return {
      tweetId,
      watchUrl,
      embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${tweetId}&theme=dark`,
      embedHtml: trimmed.includes("<blockquote") ? trimmed : undefined,
    };
  }

  // Fallback for x.com/i/status/<id> or mobile.twitter.com
  const genericStatus = trimmed.match(/(?:x\.com|twitter\.com)\/[^\s"'<>]*\/status\/(\d{6,25})/i);
  if (genericStatus) {
    const tweetId = genericStatus[1];
    return {
      tweetId,
      watchUrl: `https://x.com/i/status/${tweetId}`,
      embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${tweetId}&theme=dark`,
      embedHtml: trimmed.includes("<blockquote") ? trimmed : undefined,
    };
  }

  return null;
}

export function parseFacebookUrl(input: string): ParsedFacebook | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Extract iframe src href if user pasted Facebook embed iframe
  const iframeMatch = trimmed.match(/href=(https?%3A%2F%2F[^&"'\s]+)/i);
  if (iframeMatch) {
    const decoded = decodeURIComponent(iframeMatch[1]);
    return {
      watchUrl: decoded,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        decoded
      )}&show_text=false`,
    };
  }

  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes("facebook.com") || url.hostname.includes("fb.watch")) {
      const watchUrl = url.toString();
      return {
        watchUrl,
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          watchUrl
        )}&show_text=false`,
      };
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveVideoSources(
  input: {
    tiktokUrl?: string;
    xInput?: string;
    youtubeUrl?: string;
    facebookUrl?: string;
    primaryPlatform?: VideoPlatform;
  }
): VideoSources | null {
  const yt = input.youtubeUrl ? parseYouTubeUrl(input.youtubeUrl) : null;
  const tt = input.tiktokUrl ? parseTikTokUrl(input.tiktokUrl) : null;
  const xp = input.xInput ? parseXEmbedOrUrl(input.xInput) : null;
  const fb = input.facebookUrl ? parseFacebookUrl(input.facebookUrl) : null;

  const available: VideoPlatform[] = [];
  if (tt) available.push("tiktok");
  if (xp) available.push("x");
  if (yt) available.push("youtube");
  if (fb) available.push("facebook");

  if (available.length === 0) return null;

  const primary =
    input.primaryPlatform && available.includes(input.primaryPlatform)
      ? input.primaryPlatform
      : available[0];

  return {
    tiktokUrl: tt?.watchUrl,
    tiktokId: tt?.videoId || undefined,
    xUrl: xp?.watchUrl,
    xTweetId: xp?.tweetId,
    xEmbedHtml: xp?.embedHtml,
    youtubeUrl: yt?.watchUrl,
    youtubeId: yt?.videoId,
    facebookUrl: fb?.watchUrl,
    primaryPlatform: primary,
  };
}

export function getEffectiveVideoSources(item: {
  youtubeUrl?: string;
  youtubeId?: string;
  videoSources?: VideoSources;
}): VideoSources {
  const vs = item.videoSources;
  if (vs) {
    return {
      ...vs,
      youtubeUrl: vs.youtubeUrl || (item.youtubeUrl ? item.youtubeUrl : undefined),
      youtubeId: vs.youtubeId || (item.youtubeId ? item.youtubeId : undefined),
    };
  }
  return {
    youtubeUrl: item.youtubeUrl || undefined,
    youtubeId: item.youtubeId || undefined,
    primaryPlatform: "youtube",
  };
}

export function getAvailablePlatforms(sources: VideoSources): VideoPlatform[] {
  const list: VideoPlatform[] = [];
  if (sources.tiktokUrl) list.push("tiktok");
  if (sources.xUrl || sources.xTweetId) list.push("x");
  if (sources.youtubeId || sources.youtubeUrl) list.push("youtube");
  if (sources.facebookUrl) list.push("facebook");
  return list;
}

export function getPlatformHref(sources: VideoSources, platform: VideoPlatform): string {
  switch (platform) {
    case "tiktok":
      return sources.tiktokUrl || "#";
    case "x":
      return sources.xUrl || (sources.xTweetId ? `https://x.com/i/status/${sources.xTweetId}` : "#");
    case "youtube":
      return sources.youtubeUrl || (sources.youtubeId ? `https://www.youtube.com/watch?v=${sources.youtubeId}` : "#");
    case "facebook":
      return sources.facebookUrl || "#";
  }
}
