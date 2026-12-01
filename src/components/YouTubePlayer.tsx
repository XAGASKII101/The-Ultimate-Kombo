"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import { MediaThumb } from "./MediaThumb";

interface YouTubePlayerProps {
  youtubeId: string;
  title: string;
  thumbnailUrl?: string;
  durationLabel?: string;
  autoplayOnLoad?: boolean;
}

export function YouTubePlayer({
  youtubeId,
  title,
  thumbnailUrl,
  durationLabel,
  autoplayOnLoad = false,
}: YouTubePlayerProps) {
  const [playing, setPlaying] = useState(autoplayOnLoad);
  const resolvedThumb = thumbnailUrl || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

  if (playing) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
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
      onClick={() => setPlaying(true)}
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
        <span className="inline-flex items-center gap-2 rounded-full bg-black/75 px-3 py-1 backdrop-blur-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#a855f7]" />
          Play Reaction
        </span>
        {durationLabel && (
          <span className="rounded-full bg-black/75 px-2.5 py-1 font-mono text-[11px] text-white">
            {durationLabel}
          </span>
        )}
      </div>
    </button>
  );
}
