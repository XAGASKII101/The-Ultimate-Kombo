"use client";

import Link from "next/link";
import { BookOpen, X } from "lucide-react";
import { ReactionItem, SmartFolder } from "@/lib/types";
import { getEffectiveVideoSources } from "@/lib/video";
import { FolderBadge } from "./FolderBadge";
import { MultiPlatformPlayer } from "./MultiPlatformPlayer";

interface VideoModalProps {
  reaction: ReactionItem | null;
  customFolders?: SmartFolder[];
  onClose: () => void;
}

export function VideoModal({
  reaction,
  customFolders = [],
  onClose,
}: VideoModalProps) {
  if (!reaction) return null;
  const sources = getEffectiveVideoSources(reaction);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-xl border border-[#d8d8e0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e5e5ea] px-5 py-4">
          <div className="min-w-0 pr-4">
            <p className="text-xs font-semibold text-[#7c3aed]">
              {reaction.matchLabel}
            </p>
            <h3 className="font-display truncate text-base font-bold text-[#0d0d0f] sm:text-lg">
              {reaction.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="rounded-lg border border-[#d8d8e0] bg-[#f2f2f5] p-2 text-[#0d0d0f] transition-colors hover:bg-[#0d0d0f] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-black p-3 sm:p-4">
          <MultiPlatformPlayer
            key={reaction.id}
            sources={sources}
            title={reaction.title}
            thumbnailUrl={reaction.thumbnailUrl}
            durationLabel={reaction.durationLabel}
            autoplayYoutube
            darkSurface
          />
        </div>

        <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {reaction.folderSlugs.map((slug) => (
                <FolderBadge
                  key={slug}
                  slug={slug}
                  customFolders={customFolders}
                />
              ))}
            </div>
            <p className="text-justify text-sm text-[#6e6e77] [text-align-last:left]">{reaction.summary}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={`/articles/${reaction.articleSlug}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Read Full Article
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
