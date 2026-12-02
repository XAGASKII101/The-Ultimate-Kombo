"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { ReactionItem, SmartFolder } from "@/lib/types";
import { getFolderBySlug } from "@/lib/folders";
import { getEffectiveVideoSources } from "@/lib/video";
import { FolderCrest } from "./FolderCrest";
import { MultiPlatformPlayer } from "./MultiPlatformPlayer";

interface HeroReactionCarouselProps {
  slides: ReactionItem[];
  customFolders?: SmartFolder[];
}

const STADIUM_BACKDROPS = [
  "/images/camp-nou.jpg",
  "/images/etihad.jpg",
  "/images/camp-nou.jpg",
];

function splitHeadlineAccent(title: string): { lead: string; accent: string } {
  const words = title.trim().split(/\s+/);
  if (words.length <= 3) {
    return { lead: "", accent: title };
  }
  const splitAt = Math.max(2, words.length - 3);
  return {
    lead: words.slice(0, splitAt).join(" "),
    accent: words.slice(splitAt).join(" "),
  };
}

export function HeroReactionCarousel({
  slides,
  customFolders = [],
}: HeroReactionCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (slides.length === 0) return null;

  const current = slides[activeIndex] || slides[0];
  const backdropUrl = STADIUM_BACKDROPS[activeIndex % STADIUM_BACKDROPS.length];
  const { lead, accent } = splitHeadlineAccent(current.title);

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
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 transition-all duration-700"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d0d0f]/82 via-[#0d0d0f]/78 to-[#0d0d0f]/95"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0d0f]/70 via-transparent to-[#2e1065]/65"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-6 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        {/* Top Micro Editorial Bar */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-white/40" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
              Matchday Reactions
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono font-bold text-white">
              0{activeIndex + 1}
              <span className="text-zinc-500"> / 0{slides.length}</span>
            </span>
            <span className="hidden h-px w-10 bg-white/25 sm:inline-block" />
            <span className="text-zinc-300">{current.matchLabel}</span>
          </div>
        </div>

        {/* Open 2-Column Editorial Hero Stage */}
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Clean Video Frame + Watch caption */}
          <div className="space-y-3 lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-white/15 bg-black/55 p-1.5 shadow-2xl backdrop-blur-xs">
              <MultiPlatformPlayer
                key={current.id}
                sources={getEffectiveVideoSources(current)}
                title={current.title}
                thumbnailUrl={current.thumbnailUrl}
                durationLabel={current.durationLabel}
                darkSurface
              />
            </div>

            <Link
              href="/reactions"
              className="group flex items-center justify-between px-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
            >
              <span>Watch the reaction in vault</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#c4b5fd] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          {/* Right: Editorial Copy + Dual-Tone Headline + CTAs */}
          <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              {current.folderSlugs.map((slug) => {
                const folder = getFolderBySlug(slug, customFolders);
                if (!folder) return null;
                return (
                  <Link
                    key={slug}
                    href={`/reactions?category=${folder.category}&folder=${folder.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/8 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed]"
                  >
                    <FolderCrest folder={folder} size="xs" />
                    <span>{folder.name}</span>
                  </Link>
                );
              })}
            </div>

            <h1 className="font-display text-2xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[42px]">
              {lead ? (
                <>
                  {lead}{" "}
                  <span className="text-[#c4b5fd]">{accent}</span>
                </>
              ) : (
                accent
              )}
            </h1>

            <p className="max-w-xl text-justify text-sm leading-relaxed text-zinc-300 [text-align-last:left] sm:text-base">
              {current.summary}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href={`/articles/${current.articleSlug}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
              >
                <span>Read the breakdown</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>

              <Link
                href="/reactions"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/8 px-4 py-3 text-xs font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/15"
              >
                <span>All reactions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex items-center gap-2.5 border-t border-white/15 pt-4 text-xs italic text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#c4b5fd]" />
              <span>
                Paired full-time reaction video, transcript breakdown &amp; audio narration.
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Hero Strip: Browse Link + Slide Bar Indicators */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
          <Link
            href="/reactions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 transition-colors hover:text-white"
          >
            <span>Browse all matchday reactions</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#c4b5fd]" />
          </Link>

          {slides.length > 1 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous matchday reaction"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/8 text-zinc-300 transition-colors hover:border-white/40 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>

              <div className="flex items-center gap-1.5">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View slide ${idx + 1}`}
                    className={`h-1 rounded-sm transition-all ${
                      idx === activeIndex
                        ? "w-8 bg-[#a855f7]"
                        : "w-4 bg-white/25 hover:bg-white/50"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next matchday reaction"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/8 text-zinc-300 transition-colors hover:border-white/40 hover:text-white"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
