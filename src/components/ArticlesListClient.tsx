"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, Play, Search, SlidersHorizontal } from "lucide-react";
import { mergeAllFolders } from "@/lib/folders";
import { searchArticles } from "@/lib/search";
import { ArticleItem, SmartFolder } from "@/lib/types";
import { FolderBadge } from "./FolderBadge";
import { FolderCrest } from "./FolderCrest";
import { MediaThumb } from "./MediaThumb";

interface ArticlesListClientProps {
  articles: ArticleItem[];
  customFolders?: SmartFolder[];
}

type ArticleSort = "newest" | "oldest" | "quick";

export function ArticlesListClient({
  articles,
  customFolders = [],
}: ArticlesListClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedFolder = searchParams.get("folder") || "";
  const urlQuery = searchParams.get("q") || "";

  const [queryInput, setQueryInput] = useState(urlQuery);
  const [sortBy, setSortBy] = useState<ArticleSort>("newest");

  const syncUrl = (nextFolder: string, nextQ: string) => {
    const params = new URLSearchParams();
    if (nextFolder) params.set("folder", nextFolder);
    if (nextQ.trim()) params.set("q", nextQ.trim());
    const qs = params.toString();
    router.replace(qs ? `/articles?${qs}` : "/articles", { scroll: false });
  };

  const activeFolderSet = useMemo(() => {
    const slugs = new Set<string>();
    for (const art of articles) {
      for (const s of art.folderSlugs) slugs.add(s);
    }
    return mergeAllFolders(customFolders).filter((f) => slugs.has(f.slug));
  }, [articles, customFolders]);

  const filtered = useMemo(() => {
    let list = articles.filter((art) => {
      if (selectedFolder && !art.folderSlugs.includes(selectedFolder)) {
        return false;
      }
      return true;
    });

    const activeQuery = queryInput || urlQuery;
    if (activeQuery.trim()) {
      list = searchArticles(list, activeQuery, customFolders);
    } else {
      list = [...list].sort((a, b) => {
        if (sortBy === "oldest") {
          return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
        }
        if (sortBy === "quick") {
          return a.readMinutes - b.readMinutes;
        }
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
    }

    return list;
  }, [articles, selectedFolder, queryInput, urlQuery, customFolders, sortBy]);

  return (
    <div className="min-w-0 max-w-full space-y-6 overflow-x-hidden">
      <div className="min-w-0 space-y-3 rounded-xl border border-[#d8d8e0] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e77]" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                const nextQ = e.target.value;
                setQueryInput(nextQ);
                syncUrl(selectedFolder, nextQ);
              }}
              placeholder="Search Barca, VAR, Messi, AFCON..."
              className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] py-2.5 pl-10 pr-4 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3.5 py-2.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#6e6e77]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ArticleSort)}
              aria-label="Sort articles"
              className="bg-transparent text-xs font-semibold text-[#0d0d0f] focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="quick">Quick Reads</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => syncUrl("", queryInput)}
            className={`rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedFolder === ""
                ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                : "border-[#d8d8e0] bg-white text-[#6e6e77] hover:border-[#7c3aed] hover:text-[#0d0d0f]"
            }`}
          >
            All ({articles.length})
          </button>
          {activeFolderSet.map((folder) => (
            <button
              key={folder.slug}
              type="button"
              onClick={() =>
                syncUrl(selectedFolder === folder.slug ? "" : folder.slug, queryInput)
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedFolder === folder.slug
                  ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                  : "border-[#d8d8e0] bg-white text-[#0d0d0f] hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
              }`}
            >
              <FolderCrest folder={folder} size="xs" />
              <span>{folder.name}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d8d8e0] bg-white p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#6e6e77]" />
          <h3 className="font-display mt-3 text-base font-bold text-[#0d0d0f]">
            No articles match your search
          </h3>
          <button
            type="button"
            onClick={() => {
              setQueryInput("");
              syncUrl("", "");
            }}
            className="mt-3 rounded-lg bg-[#7c3aed] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6d28d9]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="min-w-0 space-y-4">
          {filtered.map((art) => {
            const visibleTags = art.folderSlugs.slice(0, 4);
            const extraTagCount = art.folderSlugs.length - visibleTags.length;
            return (
              <article
                key={art.id}
                className="group grid min-w-0 overflow-hidden rounded-xl border border-[#d8d8e0] bg-white transition-all hover:border-[#7c3aed] hover:shadow-2xs md:grid-cols-12"
              >
                <Link
                  href={`/articles/${art.slug}`}
                  className="relative aspect-video min-w-0 overflow-hidden bg-[#0d0d0f] md:col-span-4 md:aspect-auto md:min-h-[200px]"
                >
                  <div className="h-full w-full md:absolute md:inset-0">
                    <MediaThumb
                      src={art.thumbnailUrl}
                      alt={art.headline}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md border border-black/10 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0d0d0f] shadow-2xs">
                    <Play className="h-3 w-3 fill-[#7c3aed] text-[#7c3aed]" />
                    Paired Video
                  </span>
                </Link>

                <div className="flex min-w-0 flex-col justify-between p-5 sm:p-6 md:col-span-8">
                  <div className="min-w-0 space-y-2.5">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                        {visibleTags.map((slug) => (
                          <FolderBadge
                            key={slug}
                            slug={slug}
                            customFolders={customFolders}
                          />
                        ))}
                        {extraTagCount > 0 && (
                          <span className="inline-flex items-center rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-2 py-0.5 text-[11px] font-semibold text-[#6e6e77]">
                            +{extraTagCount} more
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-xs font-medium text-[#6e6e77]">
                        {art.readMinutes} min read
                      </span>
                    </div>

                    <Link href={`/articles/${art.slug}`} className="block min-w-0">
                      <h2 className="font-display break-words text-lg font-bold leading-snug text-[#0d0d0f] transition-colors group-hover:text-[#7c3aed] [overflow-wrap:anywhere] sm:text-xl">
                        {art.headline}
                      </h2>
                    </Link>

                    <p className="break-words text-justify text-sm leading-relaxed text-[#6e6e77] [hyphens:auto] [overflow-wrap:anywhere] [text-align-last:left]">
                      {art.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#e5e5ea] pt-4 text-xs text-[#6e6e77]">
                    <span>
                      {art.authorName} ·{" "}
                      {new Date(art.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <Link
                      href={`/articles/${art.slug}`}
                      className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#7c3aed] hover:underline"
                    >
                      Read + Watch
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
