"use client";

import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { VideoPlatform, VideoSources } from "@/lib/types";
import {
  getAvailablePlatforms,
  getPlatformHref,
  PLATFORM_LABELS,
} from "@/lib/video";
import { MediaThumb } from "./MediaThumb";

interface MultiPlatformPlayerProps {
  sources: VideoSources;
  title: string;
  thumbnailUrl?: string;
  durationLabel?: string;
  autoplayYoutube?: boolean;
  darkSurface?: boolean;
}

export function MultiPlatformPlayer({
  sources,
  title,
  thumbnailUrl,
  durationLabel,
  autoplayYoutube = false,
  darkSurface = false,
}: MultiPlatformPlayerProps) {
  const available = getAvailablePlatforms(sources);
  const initialPlatform: VideoPlatform = available.includes(sources.primaryPlatform)
    ? sources.primaryPlatform
    : available[0] || "youtube";

  const [activePlatform, setActivePlatform] = useState<VideoPlatform>(initialPlatform);
  const [youtubePlaying, setYoutubePlaying] = useState(autoplayYoutube);
  const [embedStarted, setEmbedStarted] = useState(false);

  const resolvedThumb =
    thumbnailUrl ||
    (sources.youtubeId
      ? `https://i.ytimg.com/vi/${sources.youtubeId}/hqdefault.jpg`
      : "/images/camp-nou.jpg");

  const renderPlayerStage = () => {
    if (activePlatform === "youtube" && sources.youtubeId) {
      if (youtubePlaying) {
        return (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${sources.youtubeId}?autoplay=1&rel=0`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        );
      }

      return (
        <button
          type="button"
          onClick={() => setYoutubePlaying(true)}
          className="group relative aspect-video w-full overflow-hidden rounded-lg bg-[#0d0d0f] text-left"
        >
          <MediaThumb
            src={resolvedThumb}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#0d0d0f] shadow-xl transition-all duration-200 group-hover:scale-110 group-hover:bg-[#7c3aed] group-hover:text-white">
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </div>
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
            <span className="inline-flex items-center gap-2 rounded-md bg-black/75 px-3 py-1 backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#a855f7]" />
              Play YouTube Reaction
            </span>
            {durationLabel && (
              <span className="rounded-md bg-black/75 px-2.5 py-1 font-mono text-[11px] text-white">
                {durationLabel}
              </span>
            )}
          </div>
        </button>
      );
    }

    if (activePlatform === "tiktok") {
      if (sources.tiktokId && (embedStarted || !sources.youtubeId)) {
        return (
          <div className="relative flex w-full justify-center overflow-hidden rounded-lg border border-white/10 bg-[#0d0d0f]">
            <iframe
              src={`https://www.tiktok.com/embed/v2/${sources.tiktokId}`}
              title={`${title} — TikTok`}
              allow="encrypted-media; fullscreen"
              className="h-[460px] w-full max-w-[380px] sm:h-[520px]"
            />
          </div>
        );
      }

      if (sources.tiktokId) {
        return (
          <button
            type="button"
            onClick={() => setEmbedStarted(true)}
            className="group relative aspect-video w-full overflow-hidden rounded-lg bg-[#0d0d0f] text-left"
          >
            <MediaThumb src={resolvedThumb} alt={title} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#0d0d0f] shadow-xl group-hover:bg-[#7c3aed] group-hover:text-white">
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              </div>
              <span className="rounded-md bg-black/75 px-3 py-1 text-xs font-semibold text-white">
                Load TikTok Player
              </span>
            </div>
          </button>
        );
      }

      return (
        <div className="relative flex aspect-video w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-lg bg-[#0d0d0f] p-6 text-center text-white">
          <p className="text-sm font-semibold">TikTok Short Link Attached</p>
          <a
            href={sources.tiktokUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6d28d9]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Watch on TikTok
          </a>
        </div>
      );
    }

    if (activePlatform === "x" && sources.xTweetId) {
      return (
        <div className="relative w-full overflow-hidden rounded-lg border border-white/10 bg-[#15202b]">
          <iframe
            src={`https://platform.twitter.com/embed/Tweet.html?id=${sources.xTweetId}&theme=dark`}
            title={`${title} — X Post`}
            className="h-[420px] w-full sm:h-[460px]"
          />
        </div>
      );
    }

    if (activePlatform === "facebook" && sources.facebookUrl) {
      return (
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <iframe
            src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
              sources.facebookUrl
            )}&show_text=false`}
            title={`${title} — Facebook`}
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      );
    }

    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#0d0d0f]">
        <MediaThumb src={resolvedThumb} alt={title} />
      </div>
    );
  };

  return (
    <div className="min-w-0 w-full max-w-full space-y-3 overflow-hidden">
      {renderPlayerStage()}

      {/* Multi-Platform Switcher & "Also Watch Along On" Bar */}
      {available.length > 0 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs ${
            darkSurface
              ? "border-white/15 bg-black/45 text-zinc-200"
              : "border-[#d8d8e0] bg-[#f6f6f8] text-[#0d0d0f]"
          }`}
        >
          <span
            className={`text-[11px] font-semibold ${
              darkSurface ? "text-zinc-300" : "text-[#6e6e77]"
            }`}
          >
            {available.length > 1
              ? "Active player · Watch along on:"
              : "Source platform:"}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {available.map((platform) => {
              const isCurrent = platform === activePlatform;
              const href = getPlatformHref(sources, platform);
              return (
                <div
                  key={platform}
                  className={`inline-flex items-center overflow-hidden rounded-md border text-[11px] font-semibold transition-colors ${
                    isCurrent
                      ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                      : darkSurface
                      ? "border-white/20 bg-white/10 text-zinc-200 hover:border-white/40 hover:text-white"
                      : "border-[#d8d8e0] bg-white text-[#0d0d0f] hover:border-[#7c3aed]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActivePlatform(platform);
                      setEmbedStarted(true);
                      if (platform === "youtube") setYoutubePlaying(true);
                    }}
                    className="px-2.5 py-1"
                  >
                    {PLATFORM_LABELS[platform]}
                    {platform === sources.primaryPlatform && available.length > 1
                      ? " (Main)"
                      : ""}
                  </button>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    title={`Open on ${PLATFORM_LABELS[platform]}`}
                    className={`border-l px-1.5 py-1 ${
                      isCurrent
                        ? "border-white/25 hover:bg-black/15"
                        : darkSurface
                        ? "border-white/15 hover:bg-white/10"
                        : "border-[#e5e5ea] hover:bg-[#f2f2f5]"
                    }`}
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
