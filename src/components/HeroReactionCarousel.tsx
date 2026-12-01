"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { ReactionItem, SmartFolder } from "@/lib/types";
import { getFolderBySlug } from "@/lib/folders";
import { FolderCrest } from "./FolderCrest";
import { YouTubePlayer } from "./YouTubePlayer";

interface HeroReactionCarouselProps {
  slides: ReactionItem[];
  customFolders?: SmartFolder[];
}

const STADIUM_BACKDROPS = [
  "/images/camp-nou.jpg",
  "/images/etihad.jpg",
  "/images/camp-nou.jpg",
];

export function HeroReactionCarousel({
  slides,
  customFolders = [],
}: HeroReactionCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (slides.length === 0) return null;

  const current = slides[activeIndex] || slides[0];
  const backdropUrl = STADIUM_BACKDROPS[activeIndex % STADIUM_BACKDROPS.length];

  const prevSlide = () =>
    setActiveIndex((idx) => (idx - 1 + slides.length) % slides.length);
  const nextSlide = () =>
    setActiveIndex((idx) => (idx + 1) % slides.length);

  return (
    <section className="relative w-full overflow-hidden border-b border-[#e5e5ea] bg-[#0d0d0f] text-white">
      {/* Full-Width Website Stadium Hero Background */}
      <img
        src={backdropUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45 transition-all duration-700"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d0d0f]/80 via-[#0d0d0f]/75 to-[#0d0d0f]/95"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0d0f]/70 via-transparent to-[#2e1065]/55"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <div className="overflow-hidden rounded-xl border border-white/15 bg-[#0d0d0f]/70 shadow-2xl backdrop-blur-md">
          <div className="p-5 sm:p-7">
            {/* Top Row: Live Label + Segmented Slide Controls */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-block h-2 w-2 rounded-xs bg-[#a855f7] animate-pulse" />
                <span className="text-xs font-semibold tracking-wide text-white">
                  Matchday Reactions
                </span>
                <span className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-200">
                  0{activeIndex + 1} / 0{slides.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {slides.length > 1 && (
                  <div className="flex items-center rounded-lg border border-white/15 bg-white/10 p-0.5 backdrop-blur-xs">
                    {slides.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                          idx === activeIndex
                            ? "bg-white text-[#0d0d0f] shadow-2xs"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        0{idx + 1}
                      </button>
                    ))}
                  </div>
                )}
                {slides.length > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Previous matchday reaction"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Next matchday reaction"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Active Slide Content */}
            <div className="grid items-center gap-7 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-lg border border-white/15">
                  <YouTubePlayer
                    key={current.id}
                    youtubeId={current.youtubeId}
                    title={current.title}
                    thumbnailUrl={current.thumbnailUrl}
                    durationLabel={current.durationLabel}
                  />
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {current.folderSlugs.map((slug) => {
                    const folder = getFolderBySlug(slug, customFolders);
                    if (!folder) return null;
                    return (
                      <Link
                        key={slug}
                        href={`/reactions?category=${folder.category}&folder=${folder.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition-colors hover:border-white hover:bg-white hover:text-[#0d0d0f]"
                      >
                        <FolderCrest folder={folder} size="xs" />
                        <span>{folder.name}</span>
                      </Link>
                    );
                  })}
                </div>

                <h1 className="font-display text-2xl font-bold leading-[1.15] text-white sm:text-3xl">
                  {current.title}
                </h1>

                <p className="text-sm leading-relaxed text-zinc-200 sm:text-[15px]">
                  {current.summary}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={`/articles/${current.articleSlug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Read Breakdown
                  </Link>
                  <span className="rounded-md border border-white/15 bg-black/40 px-2.5 py-1 text-xs font-medium text-zinc-300">
                    {current.matchLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Attached Action Footer Bar */}
          <Link
            href="/reactions"
            className="flex items-center justify-between border-t border-white/15 bg-black/55 px-5 py-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-black/75 hover:text-white sm:px-7"
          >
            <span>Browse all matchday reactions</span>
            <span className="inline-flex items-center gap-1.5 text-[#c4b5fd]">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
