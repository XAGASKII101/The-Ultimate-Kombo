"use client";

import { useState } from "react";

interface MediaThumbProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaThumb({
  src,
  alt,
  className = "h-full w-full object-cover",
  fallbackLabel,
}: MediaThumbProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#161124] via-[#26174a] to-[#0f0d18] p-5 text-center">
        <span className="font-display line-clamp-2 text-base font-bold text-white/90">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
