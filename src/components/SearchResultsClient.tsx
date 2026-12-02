"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Camera,
  FolderOpen,
  Headphones,
  Play,
  Search,
  Tv,
} from "lucide-react";
import { globalSearch } from "@/lib/search";
import { KomboStore, ReactionItem } from "@/lib/types";
import { FolderBadge } from "./FolderBadge";
import { MediaThumb } from "./MediaThumb";
import { VideoModal } from "./VideoModal";

interface SearchResultsClientProps {
  store: KomboStore;
  initialQuery: string;
}

type SearchTab = "all" | "reactions" | "articles" | "podcast" | "all-access";

export function SearchResultsClient({ store, initialQuery }: SearchResultsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? initialQuery;

  const [draft, setDraft] = useState(urlQuery);
  const [tab, setTab] = useState<SearchTab>("all");
  const [activeVideo, setActiveVideo] = useState<ReactionItem | null>(null);

  const results = useMemo(() => globalSearch(store, urlQuery), [store, urlQuery]);

  const totalCount =
    results.folders.length +
    results.reactions.length +
    results.articles.length +
    results.podcasts.length +
    results.allAccess.length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.replace(
      draft.trim() ? `/search?q=${encodeURIComponent(draft.trim())}` : "/search",
      { scroll: false }
    );
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-3 rounded-xl border border-[#d8d8e0] bg-white p-4 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e77]" />
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search reactions, articles, podcasts, clubs, players..."
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] py-2.5 pl-10 pr-4 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#7c3aed] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
        >
          Search
        </button>
      </form>

      {urlQuery.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-1">
            {(
              [
                { id: "all", label: `All (${totalCount})` },
                { id: "reactions", label: `Videos (${results.reactions.length})` },
                { id: "articles", label: `Articles (${results.articles.length})` },
                { id: "podcast", label: `Podcast (${results.podcasts.length})` },
                { id: "all-access", label: `All Access (${results.allAccess.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  tab === t.id
                    ? "bg-white text-[#7c3aed] shadow-2xs ring-1 ring-[#e5e5ea]"
                    : "text-[#6e6e77] hover:text-[#0d0d0f]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#6e6e77]">
            Results for <strong className="text-[#0d0d0f]">&ldquo;{urlQuery}&rdquo;</strong>
          </p>
        </div>
      )}

      {!urlQuery.trim() ? (
        <div className="rounded-xl border border-[#d8d8e0] bg-white p-12 text-center">
          <Search className="mx-auto h-9 w-9 text-[#7c3aed]" />
          <h2 className="font-display mt-3 text-lg font-bold text-[#0d0d0f]">
            Search across every Kombo video, article &amp; episode
          </h2>
          <p className="mt-1 text-xs text-[#6e6e77]">
            Try &ldquo;Barcelona&rdquo;, &ldquo;Super Eagles&rdquo;, &ldquo;Messi&rdquo;, or
            &ldquo;Champions League&rdquo;.
          </p>
        </div>
      ) : totalCount === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d8d8e0] bg-white p-12 text-center">
          <h2 className="font-display text-base font-bold text-[#0d0d0f]">
            No results found for &ldquo;{urlQuery}&rdquo;
          </h2>
          <p className="mt-1 text-xs text-[#6e6e77]">
            Try another club, country, competition, or player name.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {tab === "all" && results.folders.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6e6e77]">
                <FolderOpen className="h-4 w-4 text-[#7c3aed]" />
                Matching Folders
              </h2>
              <div className="flex flex-wrap gap-2">
                {results.folders.map((f) => (
                  <FolderBadge
                    key={f.slug}
                    slug={f.slug}
                    customFolders={store.customFolders}
                    size="md"
                  />
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "reactions") && results.reactions.length > 0 && (
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0d0d0f]">
                <Tv className="h-4 w-4 text-[#7c3aed]" />
                Matchday Reaction Videos ({results.reactions.length})
              </h2>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {results.reactions.map((rx) => (
                  <div
                    key={rx.id}
                    className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#d8d8e0] bg-white"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setActiveVideo(rx)}
                        className="group relative aspect-video w-full overflow-hidden bg-[#0d0d0f]"
                      >
                        <MediaThumb src={rx.thumbnailUrl} alt={rx.title} />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0d0d0f] transition-colors group-hover:bg-[#7c3aed] group-hover:text-white">
                            <Play className="ml-0.5 h-5 w-5 fill-current" />
                          </div>
                        </div>
                      </button>
                      <div className="space-y-1.5 p-4">
                        <h3 className="font-display text-sm font-bold text-[#0d0d0f]">
                          {rx.title}
                        </h3>
                        <p className="line-clamp-2 text-justify text-xs text-[#6e6e77] [text-align-last:left]">{rx.summary}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-dashed border-[#e5e5ea] px-4 py-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setActiveVideo(rx)}
                        className="font-semibold text-[#0d0d0f] hover:text-[#7c3aed]"
                      >
                        Watch Video
                      </button>
                      <Link
                        href={`/articles/${rx.articleSlug}`}
                        className="font-semibold text-[#7c3aed] hover:underline"
                      >
                        Read Article →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "articles") && results.articles.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0d0d0f]">
                <BookOpen className="h-4 w-4 text-[#7c3aed]" />
                Polished Articles ({results.articles.length})
              </h2>
              <div className="divide-y divide-dashed divide-[#e5e5ea] rounded-xl border border-[#d8d8e0] bg-white">
                {results.articles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/articles/${art.slug}`}
                    className="flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-[#f3eeff]/40 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-bold text-[#0d0d0f]">
                        {art.headline}
                      </h3>
                      <p className="line-clamp-2 text-justify text-xs text-[#6e6e77] [text-align-last:left]">{art.excerpt}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#7c3aed]">
                      Read
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "podcast") && results.podcasts.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0d0d0f]">
                <Headphones className="h-4 w-4 text-[#7c3aed]" />
                The Podcast ({results.podcasts.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {results.podcasts.map((ep) => (
                  <Link
                    key={ep.id}
                    href={`/all-access?tab=podcast&ep=${ep.id}`}
                    className="rounded-xl border border-[#d8d8e0] bg-white p-5 transition-colors hover:border-[#7c3aed]"
                  >
                    <p className="text-xs font-semibold text-[#7c3aed]">
                      Episode {ep.episodeNumber} · {ep.durationLabel}
                    </p>
                    <h3 className="font-display mt-1 text-base font-bold text-[#0d0d0f]">
                      {ep.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#6e6e77]">
                      {ep.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "all-access") && results.allAccess.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0d0d0f]">
                <Camera className="h-4 w-4 text-[#7c3aed]" />
                All Access ({results.allAccess.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {results.allAccess.map((item) => (
                  <Link
                    key={item.id}
                    href={`/all-access?q=${encodeURIComponent(urlQuery)}`}
                    className="rounded-xl border border-[#d8d8e0] bg-white p-5 transition-colors hover:border-[#7c3aed]"
                  >
                    <p className="text-xs font-semibold text-[#7c3aed]">
                      {item.location} · {item.eventDate}
                    </p>
                    <h3 className="font-display mt-1 text-base font-bold text-[#0d0d0f]">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#6e6e77]">
                      {item.caption}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <VideoModal
        reaction={activeVideo}
        customFolders={store.customFolders}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}
