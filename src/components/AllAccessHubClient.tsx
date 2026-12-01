"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Camera,
  Clock,
  Headphones,
  MapPin,
  Mic2,
  Play,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { searchAllAccess, searchPodcasts } from "@/lib/search";
import {
  AllAccessCategory,
  AllAccessItem,
  PodcastEpisode,
  PodcastTopic,
} from "@/lib/types";
import { MediaThumb } from "./MediaThumb";
import { YouTubePlayer } from "./YouTubePlayer";

interface AllAccessHubClientProps {
  items: AllAccessItem[];
  episodes: PodcastEpisode[];
}

type HubTab = "all" | "podcast" | "access";

const ACCESS_CATEGORIES: Record<
  "all" | AllAccessCategory,
  { label: string; icon: typeof Camera }
> = {
  all: { label: "All VIP Moments", icon: Sparkles },
  stadiums: { label: "Stadium Nights", icon: Trophy },
  players: { label: "Football Stars", icon: Users },
  celebrities: { label: "Celebrity Linkups", icon: Camera },
};

const TOPIC_LABELS: Record<"all" | PodcastTopic, string> = {
  all: "All Episodes",
  "manager-sackings": "Manager Sackings",
  transfers: "Transfer Window",
  "guest-appearance": "Guest Appearances",
  "football-drama": "Football Drama",
};

export function AllAccessHubClient({ items, episodes }: AllAccessHubClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlTab = searchParams.get("tab");
  const urlEp = searchParams.get("ep") || "";
  const urlQuery = searchParams.get("q") || "";

  const activeTab: HubTab =
    urlTab === "podcast" || urlTab === "access" ? urlTab : "all";

  const [accessCategory, setAccessCategory] = useState<"all" | AllAccessCategory>("all");
  const [podcastTopic, setPodcastTopic] = useState<"all" | PodcastTopic>("all");
  const [query, setQuery] = useState(urlQuery);
  const [selectedEpId, setSelectedEpId] = useState<string>(urlEp || episodes[0]?.id || "");
  const [activeLightbox, setActiveLightbox] = useState<AllAccessItem | null>(null);

  const setTab = (nextTab: HubTab) => {
    const params = new URLSearchParams();
    if (nextTab !== "all") params.set("tab", nextTab);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    router.replace(qs ? `/all-access?${qs}` : "/all-access", { scroll: false });
  };

  const filteredAccess = useMemo(() => {
    let list =
      accessCategory === "all"
        ? items
        : items.filter((item) => item.category === accessCategory);
    if (query.trim()) {
      list = searchAllAccess(list, query);
    }
    return list;
  }, [items, accessCategory, query]);

  const filteredEpisodes = useMemo(() => {
    let list =
      podcastTopic === "all"
        ? episodes
        : episodes.filter((ep) => ep.topic === podcastTopic);
    if (query.trim()) {
      list = searchPodcasts(list, query);
    }
    return list;
  }, [episodes, podcastTopic, query]);

  const activeEpisode =
    episodes.find((e) => e.id === selectedEpId) ||
    filteredEpisodes[0] ||
    episodes[0];

  const showPodcast = activeTab === "all" || activeTab === "podcast";
  const showAccess = activeTab === "all" || activeTab === "access";

  return (
    <div className="space-y-8">
      {/* Unified Hub Switcher + Search */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#d8d8e0] bg-white p-4 sm:flex-row sm:items-center">
        <div className="inline-flex flex-wrap rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-1">
          {(
            [
              { id: "all", label: "Everything" },
              { id: "access", label: `VIP & Stadiums (${items.length})` },
              { id: "podcast", label: `The Podcast (${episodes.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === t.id
                  ? "bg-white text-[#7c3aed] shadow-2xs ring-1 ring-[#e5e5ea]"
                  : "text-[#6e6e77] hover:text-[#0d0d0f]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e77]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stadiums, guests, episodes..."
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] py-2 pl-10 pr-4 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* SECTION A: THE PODCAST */}
      {showPodcast && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 px-1">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0d0d0f] sm:text-xl">
                The Podcast
              </h2>
              <p className="text-xs text-[#6e6e77]">
                Long-form football debates, manager sackings &amp; guest appearances
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  "all",
                  "manager-sackings",
                  "transfers",
                  "guest-appearance",
                  "football-drama",
                ] as const
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPodcastTopic(t)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    podcastTopic === t
                      ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                      : "border-[#d8d8e0] bg-white text-[#6e6e77] hover:border-[#7c3aed] hover:text-[#0d0d0f]"
                  }`}
                >
                  {TOPIC_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {activeEpisode && (
            <div className="rounded-xl border border-[#d8d8e0] bg-white p-5 sm:p-7">
              <div className="grid items-center gap-7 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <YouTubePlayer
                    key={activeEpisode.id}
                    youtubeId={activeEpisode.youtubeId}
                    title={activeEpisode.title}
                    thumbnailUrl={activeEpisode.thumbnailUrl}
                    durationLabel={activeEpisode.durationLabel}
                  />
                </div>

                <div className="space-y-4 lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#7c3aed] px-3 py-1 text-xs font-semibold text-white">
                      <Mic2 className="h-3.5 w-3.5" />
                      Episode {activeEpisode.episodeNumber}
                    </span>
                    <span className="rounded-md border border-[#7c3aed]/25 bg-[#f3eeff] px-3 py-1 text-xs font-semibold text-[#6d28d9]">
                      {TOPIC_LABELS[activeEpisode.topic]}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-bold leading-snug text-[#0d0d0f] sm:text-2xl">
                    {activeEpisode.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-[#6e6e77]">
                    {activeEpisode.description}
                  </p>

                  {activeEpisode.highlights.length > 0 && (
                    <div className="space-y-1.5 rounded-lg border border-[#e5e5ea] bg-[#f6f6f8] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
                        Timestamps &amp; Topics
                      </p>
                      <ul className="space-y-1 text-xs text-[#0d0d0f]">
                        {activeEpisode.highlights.map((h, i) => (
                          <li key={i} className="font-mono">
                            {h}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {filteredEpisodes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d8d8e0] bg-white p-8 text-center text-sm text-[#6e6e77]">
              No podcast episodes match your filter.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredEpisodes.map((ep) => {
                const isCurrent = activeEpisode?.id === ep.id;
                return (
                  <div
                    key={ep.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-white transition-all ${
                      isCurrent
                        ? "border-[#7c3aed] ring-1 ring-[#7c3aed]"
                        : "border-[#d8d8e0] hover:border-[#7c3aed]"
                    }`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedEpId(ep.id)}
                        className="group relative aspect-video w-full overflow-hidden bg-[#0d0d0f] text-left"
                      >
                        <MediaThumb
                          src={ep.thumbnailUrl}
                          alt={ep.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0d0d0f] shadow-lg transition-all group-hover:scale-110 group-hover:bg-[#7c3aed] group-hover:text-white">
                            <Play className="ml-0.5 h-5 w-5 fill-current" />
                          </div>
                        </div>
                        <span className="absolute bottom-2.5 left-3 rounded-md bg-black/75 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          EP {ep.episodeNumber}
                        </span>
                        <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-md bg-black/75 px-2.5 py-0.5 font-mono text-[11px] text-white">
                          <Clock className="h-3 w-3" />
                          {ep.durationLabel}
                        </span>
                      </button>

                      <div className="space-y-2 p-5">
                        <p className="text-xs font-medium text-[#7c3aed]">
                          {TOPIC_LABELS[ep.topic]}
                          {ep.guestName ? ` · ${ep.guestName}` : ""}
                        </p>
                        <h4 className="font-display text-base font-bold leading-snug text-[#0d0d0f]">
                          {ep.title}
                        </h4>
                        <p className="line-clamp-2 text-xs text-[#6e6e77]">
                          {ep.description}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-dashed border-[#e5e5ea] px-5 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEpId(ep.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7c3aed] hover:underline"
                      >
                        <Headphones className="h-3.5 w-3.5" />
                        {isCurrent ? "Loaded in Player" : "Play Episode ↑"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION B: ALL ACCESS (Stadiums, Players & Celebrities) */}
      {showAccess && (
        <section className="space-y-5 pt-2">
          <div className="flex flex-wrap items-end justify-between gap-4 px-1">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0d0d0f] sm:text-xl">
                VIP &amp; Stadiums
              </h2>
              <p className="text-xs text-[#6e6e77]">
                Pitchside moments, footballers &amp; celebrity linkups
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["all", "stadiums", "players", "celebrities"] as const).map((cat) => {
                const meta = ACCESS_CATEGORIES[cat];
                const Icon = meta.icon;
                const active = accessCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAccessCategory(cat)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                        : "border-[#d8d8e0] bg-white text-[#6e6e77] hover:border-[#7c3aed] hover:text-[#0d0d0f]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredAccess.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d8d8e0] bg-white p-8 text-center text-sm text-[#6e6e77]">
              No All Access moments match your filter.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredAccess.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLightbox(item)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#d8d8e0] bg-white text-left transition-all hover:border-[#7c3aed]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0d0d0f]">
                    <MediaThumb
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                    <div className="absolute left-3.5 top-3.5">
                      <span className="rounded-md border border-black/10 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0d0d0f]">
                        {ACCESS_CATEGORIES[item.category].label}
                      </span>
                    </div>

                    {item.mediaType === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0d0d0f] shadow-lg transition-all group-hover:scale-110 group-hover:bg-[#7c3aed] group-hover:text-white">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </div>
                      </div>
                    )}

                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-white">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <MapPin className="h-3.5 w-3.5 text-[#c4b5fd]" />
                        {item.location}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-200">
                        {item.eventDate}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 p-5">
                    <h3 className="font-display text-base font-bold leading-snug text-[#0d0d0f] transition-colors group-hover:text-[#7c3aed]">
                      {item.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#6e6e77]">
                      {item.caption}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Lightbox Modal */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setActiveLightbox(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-xl border border-[#d8d8e0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e5e5ea] px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-[#7c3aed]">
                  {activeLightbox.location} · {activeLightbox.eventDate}
                </p>
                <h3 className="font-display text-base font-bold text-[#0d0d0f] sm:text-lg">
                  {activeLightbox.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLightbox(null)}
                aria-label="Close lightbox"
                className="rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-2 text-[#0d0d0f] transition-colors hover:bg-[#0d0d0f] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeLightbox.mediaType === "video" && activeLightbox.youtubeId ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${activeLightbox.youtubeId}?autoplay=1&rel=0`}
                  title={activeLightbox.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            ) : (
              <div className="max-h-[70vh] w-full overflow-hidden bg-[#0d0d0f]">
                <img
                  src={activeLightbox.imageUrl}
                  alt={activeLightbox.title}
                  className="mx-auto max-h-[70vh] w-full object-contain"
                />
              </div>
            )}

            <div className="p-6">
              <p className="text-sm leading-relaxed text-[#44444c]">
                {activeLightbox.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
