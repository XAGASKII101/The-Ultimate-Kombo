"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Camera,
  FolderOpen,
  Headphones,
  Search,
  Tv,
  X,
} from "lucide-react";
import { globalSearch } from "@/lib/search";
import { KomboStore } from "@/lib/types";
import { FolderCrest } from "./FolderCrest";
import { MediaThumb } from "./MediaThumb";

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  "Barcelona",
  "Super Eagles",
  "Messi",
  "Champions League",
  "Real Madrid",
  "Arsenal",
];

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [store, setStore] = useState<KomboStore | null>(null);
  const loading = open && store === null;

  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 20);
    if (!store) {
      fetch("/api/store")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: KomboStore | null) => {
          if (data) setStore(data);
        });
    }
    return () => clearTimeout(focusTimer);
  }, [open, store]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const results = useMemo(() => {
    if (!store || !query.trim()) return null;
    return globalSearch(store, query);
  }, [store, query]);

  const totalHits = results
    ? results.folders.length +
      results.reactions.length +
      results.articles.length +
      results.podcasts.length +
      results.allAccess.length
    : 0;

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#d8d8e0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-b border-[#e5e5ea] px-4 py-3.5"
        >
          <Search className="h-4 w-4 shrink-0 text-[#7c3aed]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos, articles, clubs, players..."
            className="w-full bg-transparent text-sm text-[#0d0d0f] placeholder:text-[#6e6e77] focus:outline-none sm:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-2.5 py-1 text-xs font-semibold text-[#6e6e77] hover:text-[#0d0d0f]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-2 text-[#0d0d0f] transition-colors hover:bg-[#0d0d0f] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-5">
          {!query.trim() ? (
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
                Popular Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                  >
                    {term}
                  </button>
                ))}
              </div>
              <p className="pt-1 text-xs text-[#6e6e77]">
                Tip: Recognizes aliases like <span className="font-mono text-[#0d0d0f]">barca</span>,{" "}
                <span className="font-mono text-[#0d0d0f]">naija</span>,{" "}
                <span className="font-mono text-[#0d0d0f]">ucl</span>, or{" "}
                <span className="font-mono text-[#0d0d0f]">epl</span>.
              </p>
            </div>
          ) : loading ? (
            <div className="space-y-3 py-2">
              <div className="h-4 w-28 animate-pulse rounded-sm bg-[#e5e5ea]" />
              <div className="h-14 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
              <div className="h-14 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
              <div className="h-14 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
            </div>
          ) : results && totalHits === 0 ? (
            <div className="py-10 text-center">
              <p className="font-display text-base font-bold text-[#0d0d0f]">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#6e6e77]">
                Try a club name, country, or player.
              </p>
            </div>
          ) : (
            results && (
              <div className="space-y-5">
                {results.folders.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
                      <FolderOpen className="h-3.5 w-3.5 text-[#7c3aed]" />
                      Folders
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {results.folders.slice(0, 6).map((f) => (
                        <Link
                          key={f.slug}
                          href={`/reactions?category=${f.category}&folder=${f.slug}`}
                          onClick={onClose}
                          className="inline-flex items-center gap-2 rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                        >
                          <FolderCrest folder={f} size="xs" />
                          {f.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {results.reactions.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
                      <Tv className="h-3.5 w-3.5 text-[#7c3aed]" />
                      Matchday Reactions ({results.reactions.length})
                    </p>
                    <div className="divide-y divide-dashed divide-[#e5e5ea] rounded-lg border border-[#d8d8e0] bg-white">
                      {results.reactions.slice(0, 3).map((rx) => (
                        <Link
                          key={rx.id}
                          href={`/reactions?q=${encodeURIComponent(query.trim())}`}
                          onClick={onClose}
                          className="flex items-center gap-3 p-3 transition-colors hover:bg-[#f3eeff]/45"
                        >
                          <div className="h-11 w-18 shrink-0 overflow-hidden rounded-md bg-[#0d0d0f]">
                            <MediaThumb src={rx.thumbnailUrl} alt={rx.title} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#0d0d0f]">
                              {rx.title}
                            </p>
                            <p className="truncate text-xs text-[#6e6e77]">
                              {rx.matchLabel} · {rx.durationLabel}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#7c3aed]" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {results.articles.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
                      <BookOpen className="h-3.5 w-3.5 text-[#7c3aed]" />
                      Articles ({results.articles.length})
                    </p>
                    <div className="divide-y divide-dashed divide-[#e5e5ea] rounded-lg border border-[#d8d8e0] bg-white">
                      {results.articles.slice(0, 3).map((art) => (
                        <Link
                          key={art.id}
                          href={`/articles/${art.slug}`}
                          onClick={onClose}
                          className="flex items-center justify-between gap-3 p-3.5 transition-colors hover:bg-[#f3eeff]/45"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#0d0d0f]">
                              {art.headline}
                            </p>
                            <p className="truncate text-xs text-[#6e6e77]">
                              {art.readMinutes} min read · Video + Article
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#7c3aed]" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {(results.podcasts.length > 0 || results.allAccess.length > 0) && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {results.podcasts.slice(0, 2).map((ep) => (
                      <Link
                        key={ep.id}
                        href={`/all-access?tab=podcast&ep=${ep.id}`}
                        onClick={onClose}
                        className="flex items-center gap-2.5 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-3 transition-colors hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
                      >
                        <Headphones className="h-4 w-4 shrink-0 text-[#7c3aed]" />
                        <span className="truncate text-xs font-semibold text-[#0d0d0f]">
                          EP {ep.episodeNumber}: {ep.title}
                        </span>
                      </Link>
                    ))}
                    {results.allAccess.slice(0, 2).map((aa) => (
                      <Link
                        key={aa.id}
                        href={`/all-access?q=${encodeURIComponent(query.trim())}`}
                        onClick={onClose}
                        className="flex items-center gap-2.5 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-3 transition-colors hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
                      >
                        <Camera className="h-4 w-4 shrink-0 text-[#7c3aed]" />
                        <span className="truncate text-xs font-semibold text-[#0d0d0f]">
                          {aa.title}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="pt-1 text-right">
                  <Link
                    href={`/search?q=${encodeURIComponent(query.trim())}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c3aed] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
                  >
                    View all {totalHits} results
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
