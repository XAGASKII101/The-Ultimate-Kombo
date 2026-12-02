"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Play,
  Search,
  SlidersHorizontal,
  Tv,
} from "lucide-react";
import {
  FOLDER_CATEGORY_LABELS,
  getFolderBySlug,
  mergeAllFolders,
} from "@/lib/folders";
import { searchReactions } from "@/lib/search";
import { FolderCategory, ReactionItem, SmartFolder } from "@/lib/types";
import { getAvailablePlatforms, getEffectiveVideoSources, PLATFORM_LABELS } from "@/lib/video";
import { FolderBadge } from "./FolderBadge";
import { FolderCrest } from "./FolderCrest";
import { MediaThumb } from "./MediaThumb";
import { VideoModal } from "./VideoModal";

interface ReactionVaultClientProps {
  reactions: ReactionItem[];
  customFolders?: SmartFolder[];
  initialCategory?: "all" | FolderCategory;
  initialFolder?: string;
}

type SortOption = "newest" | "oldest" | "shortest" | "longest";

const VALID_CATEGORIES = new Set(["all", "clubs", "countries", "competitions", "topics"]);

function parseDurationSeconds(label: string): number {
  const parts = label.split(":").map((n) => Number(n));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

export function ReactionVaultClient({
  reactions,
  customFolders = [],
  initialCategory = "all",
  initialFolder = "",
}: ReactionVaultClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [activeVideo, setActiveVideo] = useState<ReactionItem | null>(null);

  const urlCat = searchParams.get("category");
  const urlFolder = searchParams.get("folder");
  const urlComp = searchParams.get("comp") || "";
  const urlQuery = searchParams.get("q") ?? "";

  const [queryInput, setQueryInput] = useState(urlQuery);

  const selectedFolder = urlFolder ?? initialFolder;
  const category: "all" | FolderCategory =
    urlCat && VALID_CATEGORIES.has(urlCat)
      ? (urlCat as "all" | FolderCategory)
      : urlFolder !== null
      ? "all"
      : initialCategory;

  const allFolders = useMemo(() => mergeAllFolders(customFolders), [customFolders]);

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const rx of reactions) {
      for (const slug of rx.folderSlugs) {
        counts[slug] = (counts[slug] || 0) + 1;
      }
    }
    return counts;
  }, [reactions]);

  const activeFolders = useMemo(
    () => allFolders.filter((f) => (folderCounts[f.slug] || 0) > 0),
    [allFolders, folderCounts]
  );

  const activeCategories = useMemo(() => {
    const present = new Set(activeFolders.map((f) => f.category));
    return (["all", "clubs", "countries", "competitions", "topics"] as const).filter(
      (c) => c === "all" || present.has(c)
    );
  }, [activeFolders]);

  const competitionFolders = useMemo(
    () => activeFolders.filter((f) => f.category === "competitions"),
    [activeFolders]
  );

  const syncUrl = (
    nextCat: "all" | FolderCategory,
    nextFolder: string,
    nextComp: string,
    nextQ: string
  ) => {
    const params = new URLSearchParams();
    if (nextCat !== "all") params.set("category", nextCat);
    if (nextFolder) params.set("folder", nextFolder);
    if (nextComp) params.set("comp", nextComp);
    if (nextQ.trim()) params.set("q", nextQ.trim());
    const qs = params.toString();
    router.replace(qs ? `/reactions?${qs}` : "/reactions", { scroll: false });
  };

  const activeFolderObj = selectedFolder
    ? getFolderBySlug(selectedFolder, customFolders)
    : undefined;
  const activeCompObj = urlComp ? getFolderBySlug(urlComp, customFolders) : undefined;

  const filteredReactions = useMemo(() => {
    let list = reactions.filter((rx) => {
      if (selectedFolder && !rx.folderSlugs.includes(selectedFolder)) {
        return false;
      }
      if (urlComp && !rx.folderSlugs.includes(urlComp)) {
        return false;
      }
      if (!selectedFolder && category !== "all") {
        const categoryFolderSlugs = new Set(
          allFolders.filter((f) => f.category === category).map((f) => f.slug)
        );
        if (!rx.folderSlugs.some((slug) => categoryFolderSlugs.has(slug))) {
          return false;
        }
      }
      return true;
    });

    const activeQuery = queryInput || urlQuery;
    if (activeQuery.trim()) {
      list = searchReactions(list, activeQuery, customFolders);
    } else {
      list = [...list].sort((a, b) => {
        if (sortBy === "oldest") {
          return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
        }
        if (sortBy === "shortest") {
          return parseDurationSeconds(a.durationLabel) - parseDurationSeconds(b.durationLabel);
        }
        if (sortBy === "longest") {
          return parseDurationSeconds(b.durationLabel) - parseDurationSeconds(a.durationLabel);
        }
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
    }

    return list;
  }, [
    reactions,
    selectedFolder,
    urlComp,
    category,
    allFolders,
    queryInput,
    urlQuery,
    customFolders,
    sortBy,
  ]);

  const handleCategoryChange = (nextCategory: "all" | FolderCategory) => {
    let nextFolder = selectedFolder;
    if (nextCategory === "all") {
      nextFolder = "";
    } else {
      const stillValid = allFolders.some(
        (f) => f.slug === selectedFolder && f.category === nextCategory
      );
      if (!stillValid) nextFolder = "";
    }
    const nextComp = nextCategory === "competitions" ? "" : urlComp;
    syncUrl(nextCategory, nextFolder, nextComp, queryInput);
  };

  const handleFolderSelect = (slug: string) => {
    const nextFolder = selectedFolder === slug ? "" : slug;
    const nextComp =
      getFolderBySlug(slug, customFolders)?.category === "competitions" ? "" : urlComp;
    syncUrl(category, nextFolder, nextComp, queryInput);
  };

  const handleCompRefine = (compSlug: string) => {
    const nextComp = urlComp === compSlug ? "" : compSlug;
    syncUrl(category, selectedFolder, nextComp, queryInput);
  };

  const renderFolderGroup = (groupCat: FolderCategory, label: string) => {
    const folders = activeFolders.filter((f) => f.category === groupCat);
    if (folders.length === 0) return null;
    return (
      <div key={groupCat} className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
          {label}
        </p>
        <div className="flex flex-wrap gap-2">
          {folders.map((folder) => {
            const count = folderCounts[folder.slug] || 0;
            const active = selectedFolder === folder.slug;
            return (
              <button
                key={folder.slug}
                type="button"
                onClick={() => handleFolderSelect(folder.slug)}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                    : "border-[#d8d8e0] bg-white text-[#0d0d0f] hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
                }`}
              >
                <FolderCrest folder={folder} size="xs" />
                <span>{folder.name}</span>
                <span
                  className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "border border-[#e5e5ea] bg-[#f6f6f8] text-[#6e6e77]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Clean Search + Segmented Category Tabs */}
      <div className="space-y-3 rounded-xl border border-[#d8d8e0] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e77]" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                const nextQ = e.target.value;
                setQueryInput(nextQ);
                syncUrl(category, selectedFolder, urlComp, nextQ);
              }}
              placeholder="Search Barca, Messi, UCL, Osimhen..."
              className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] py-2.5 pl-10 pr-4 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3.5 py-2.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#6e6e77]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort reactions"
              className="bg-transparent text-xs font-semibold text-[#0d0d0f] focus:outline-none"
            >
              <option value="newest">Newest Matchday</option>
              <option value="oldest">Oldest First</option>
              <option value="shortest">Shortest Clips</option>
              <option value="longest">Longest Breakdowns</option>
            </select>
          </div>
        </div>

        {/* Segmented Tab Track */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-1">
            {activeCategories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-white text-[#7c3aed] shadow-2xs ring-1 ring-[#e5e5ea]"
                      : "text-[#6e6e77] hover:text-[#0d0d0f]"
                  }`}
                >
                  {FOLDER_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          {(selectedFolder || urlComp || queryInput) && (
            <button
              type="button"
              onClick={() => {
                setQueryInput("");
                syncUrl("all", "", "", "");
              }}
              className="text-xs font-semibold text-[#7c3aed] underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Grouped Active Folders */}
        <div className="space-y-3.5 border-t border-dashed border-[#e5e5ea] pt-4">
          {category === "all" ? (
            <div className="space-y-3.5">
              {renderFolderGroup("clubs", "Clubs")}
              {renderFolderGroup("countries", "Countries")}
              {renderFolderGroup("competitions", "Competitions")}
              {renderFolderGroup("topics", "Banter & Topics")}
            </div>
          ) : (
            renderFolderGroup(category, FOLDER_CATEGORY_LABELS[category])
          )}

          {activeFolderObj &&
            activeFolderObj.category !== "competitions" &&
            competitionFolders.length > 0 && (
              <div className="border-t border-dashed border-[#e5e5ea] pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
                  Refine {activeFolderObj.name} by Competition
                </p>
                <div className="flex flex-wrap gap-2">
                  {competitionFolders.map((comp) => {
                    const active = urlComp === comp.slug;
                    return (
                      <button
                        key={comp.slug}
                        type="button"
                        onClick={() => handleCompRefine(comp.slug)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                            : "border-[#d8d8e0] bg-white text-[#0d0d0f] hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
                        }`}
                      >
                        <FolderCrest folder={comp} size="xs" />
                        <span>{comp.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* Active Folder Spotlight Bar */}
      {activeFolderObj && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#d8d8e0] bg-white p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#e5e5ea] bg-[#f3eeff] p-2">
              <FolderCrest folder={activeFolderObj} size="md" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0d0d0f]">
                {activeFolderObj.name}
                {activeCompObj ? ` × ${activeCompObj.name}` : ""}
              </h2>
              <p className="text-xs text-[#6e6e77]">
                {filteredReactions.length}{" "}
                {filteredReactions.length === 1 ? "reaction video" : "reaction videos"}
              </p>
            </div>
          </div>

          <Link
            href={`/articles?folder=${activeFolderObj.slug}`}
            className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#7c3aed] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {activeFolderObj.name} Articles
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Reactions Video Grid */}
      {filteredReactions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d8d8e0] bg-white p-12 text-center">
          <Tv className="mx-auto h-10 w-10 text-[#6e6e77]" />
          <h3 className="font-display mt-3 text-base font-bold text-[#0d0d0f]">
            No reactions match this combination
          </h3>
          <p className="mt-1 text-xs text-[#6e6e77]">
            Try removing the competition filter or{" "}
            <button
              type="button"
              onClick={() => {
                setQueryInput("");
                syncUrl("all", "", "", "");
              }}
              className="font-semibold text-[#7c3aed] underline"
            >
              reset all filters
            </button>
            .
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredReactions.map((rx) => {
            const platforms = getAvailablePlatforms(getEffectiveVideoSources(rx));
            return (
              <div
                key={rx.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#d8d8e0] bg-white transition-all hover:border-[#7c3aed] hover:shadow-2xs"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveVideo(rx)}
                    className="relative block aspect-video w-full overflow-hidden bg-[#0d0d0f] text-left"
                  >
                    <MediaThumb
                      src={rx.thumbnailUrl}
                      alt={rx.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0d0d0f] shadow-lg transition-all group-hover:scale-110 group-hover:bg-[#7c3aed] group-hover:text-white">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </div>
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white">
                      <span className="rounded-md bg-black/75 px-2.5 py-0.5">
                        {rx.matchLabel}
                      </span>
                      <span className="rounded-md bg-black/75 px-2.5 py-0.5 font-mono">
                        {rx.durationLabel}
                      </span>
                    </div>
                  </button>

                  <div className="space-y-2.5 p-5">
                    <div className="flex flex-wrap gap-1.5">
                      {rx.folderSlugs.map((slug) => (
                        <FolderBadge
                          key={slug}
                          slug={slug}
                          customFolders={customFolders}
                          clickable={false}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveVideo(rx)}
                      className="text-left"
                    >
                      <h3 className="font-display text-base font-bold leading-snug text-[#0d0d0f] transition-colors group-hover:text-[#7c3aed]">
                        {rx.title}
                      </h3>
                    </button>
                    <p className="line-clamp-2 text-justify text-xs leading-relaxed text-[#6e6e77] [text-align-last:left]">
                      {rx.summary}
                    </p>
                    {platforms.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {platforms.map((p) => (
                          <span
                            key={p}
                            className="rounded-sm border border-[#e5e5ea] bg-[#f6f6f8] px-1.5 py-0.5 text-[10px] font-semibold text-[#6e6e77]"
                          >
                            {PLATFORM_LABELS[p]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-dashed border-[#e5e5ea] px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => setActiveVideo(rx)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:text-[#7c3aed]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Watch Video
                  </button>
                  <Link
                    href={`/articles/${rx.articleSlug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Read Article
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VideoModal
        reaction={activeVideo}
        customFolders={customFolders}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}
