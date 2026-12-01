"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { MatchPick, PickStatus } from "@/lib/types";
import { MediaThumb } from "./MediaThumb";
import { TelegramIcon } from "./SocialIcons";

interface PicksBoardClientProps {
  picks: MatchPick[];
  nowIso: string;
}

const STATUS_BADGE: Record<
  PickStatus,
  { label: string; classes: string }
> = {
  LIVE: {
    label: "Live Pick",
    classes: "bg-[#ef4444] text-white",
  },
  PENDING: {
    label: "Upcoming",
    classes: "bg-[#f3eeff] text-[#6d28d9]",
  },
  WON: {
    label: "Won ✓",
    classes: "bg-emerald-50 text-emerald-700",
  },
  LOST: {
    label: "Lost",
    classes: "bg-[#f2f2f5] text-[#6e6e77]",
  },
  UPDATE: {
    label: "Community",
    classes: "bg-[#0d0d0f] text-white",
  },
};

function formatTimeLeft(expiresAt: string | null, isLongshot: boolean, nowMs: number): string {
  if (!expiresAt) return isLongshot ? "Pinned Longshot" : "Pinned";
  const diffMs = new Date(expiresAt).getTime() - nowMs;
  if (diffMs <= 0) return "Expired";
  const hours = Math.floor(diffMs / 3600000);
  if (hours >= 24) {
    const days = Math.ceil(hours / 24);
    return isLongshot ? `Longshot · ${days}d left` : `${days}d left`;
  }
  return `${Math.max(1, hours)}h left`;
}

export function PicksBoardClient({ picks, nowIso }: PicksBoardClientProps) {
  const [filter, setFilter] = useState<"ALL" | "PICKS" | "COMMUNITY" | "SETTLED">("ALL");
  const nowMs = new Date(nowIso).getTime();

  const activePosts = useMemo(() => {
    return picks.filter((p) => {
      if (!p.expiresAt) return true;
      return new Date(p.expiresAt).getTime() > nowMs;
    });
  }, [picks, nowMs]);

  const stats = useMemo(() => {
    const settled = activePosts.filter((p) => p.status === "WON" || p.status === "LOST");
    const won = settled.filter((p) => p.status === "WON").length;
    const matchPicks = activePosts.filter((p) => p.postType === "pick").length;
    const communityDrops = activePosts.filter(
      (p) => p.postType === "community" || p.isLongshot
    ).length;
    const winRate = settled.length ? Math.round((won / settled.length) * 100) : 0;
    return {
      total: activePosts.length,
      matchPicks,
      communityDrops,
      won,
      settled: settled.length,
      winRate,
    };
  }, [activePosts]);

  const filteredPosts = useMemo(() => {
    if (filter === "PICKS") {
      return activePosts.filter((p) => p.postType === "pick");
    }
    if (filter === "COMMUNITY") {
      return activePosts.filter((p) => p.postType === "community" || p.isLongshot);
    }
    if (filter === "SETTLED") {
      return activePosts.filter((p) => p.status === "WON" || p.status === "LOST");
    }
    return activePosts;
  }, [activePosts, filter]);

  return (
    <div className="space-y-6">
      {/* Direct Telegram Funnel Hero Card with Stadium Backdrop */}
      <section className="relative overflow-hidden rounded-xl border border-[#27272f] bg-[#0d0d0f] p-6 text-white sm:p-9">
        <img
          src="/images/camp-nou.jpg"
          alt="Matchday stadium"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0d0f] via-[#0d0d0f]/90 to-[#2e1065]/65" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <img
              src="/kombo-logo.png"
              alt="KOMBO"
              className="h-5 w-auto opacity-95"
            />
            <h2 className="font-display text-xl font-bold leading-tight sm:text-3xl">
              Get Daily Slips, Links &amp; Live Drops on Kombo&apos;s Telegram
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              Daily game slips clear automatically after 24 hours—while multi-day longshots stay
              pinned until kickoff.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
            <a
              href="https://t.me/ultimatekombo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#7c3aed] px-7 py-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
            >
              <TelegramIcon className="h-4 w-4" />
              Join Official Telegram
            </a>
            <span className="text-center text-xs text-zinc-300">
              Free Community Access · @ultimatekombo
            </span>
          </div>
        </div>
      </section>

      {/* Segmented Filter Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#d8d8e0] bg-white p-4 sm:flex-row sm:items-center">
        <div className="inline-flex flex-wrap rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-1">
          {(
            [
              { id: "ALL", label: `All (${stats.total})` },
              { id: "PICKS", label: `Slips (${stats.matchPicks})` },
              { id: "COMMUNITY", label: `Longshots (${stats.communityDrops})` },
              { id: "SETTLED", label: `Settled (${stats.settled})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                filter === tab.id
                  ? "bg-white text-[#7c3aed] shadow-2xs ring-1 ring-[#e5e5ea]"
                  : "text-[#6e6e77] hover:text-[#0d0d0f]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {stats.settled > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-emerald-700">
            <TrendingUp className="h-4 w-4" />
            Win Rate: {stats.winRate}% ({stats.won}/{stats.settled})
          </span>
        )}
      </div>

      {/* Feed Cards */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d8d8e0] bg-white p-12 text-center">
          <p className="font-display text-base font-bold text-[#0d0d0f]">
            No active posts right now
          </p>
          <p className="mt-1 text-xs text-[#6e6e77]">
            Check back before kickoff or join Kombo&apos;s Telegram for the next drop.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredPosts.map((pick) => {
            const badge = STATUS_BADGE[pick.status];
            const expiryText = formatTimeLeft(pick.expiresAt, pick.isLongshot, nowMs);
            return (
              <div
                key={pick.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#d8d8e0] bg-white transition-all hover:border-[#7c3aed]"
              >
                {pick.imageUrl && (
                  <div className="relative aspect-video w-full overflow-hidden bg-[#0d0d0f]">
                    <MediaThumb src={pick.imageUrl} alt={pick.fixture} />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#6e6e77]">
                          {pick.competition} · {pick.kickoffText}
                        </p>
                        <h3 className="font-display mt-1 text-lg font-bold text-[#0d0d0f]">
                          {pick.fixture}
                        </h3>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${badge.classes}`}
                        >
                          {pick.status === "WON" && <CheckCircle2 className="h-3 w-3" />}
                          {pick.status === "LOST" && <XCircle className="h-3 w-3" />}
                          {pick.status === "PENDING" && <Clock className="h-3 w-3" />}
                          {badge.label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#e5e5ea] bg-[#f6f6f8] px-2.5 py-0.5 text-[10px] font-semibold text-[#6e6e77]">
                          {pick.isLongshot && <Flame className="h-2.5 w-2.5 text-[#7c3aed]" />}
                          {expiryText}
                        </span>
                      </div>
                    </div>

                    {(pick.postType === "pick" || (pick.odds && pick.odds !== "-")) && (
                      <div className="flex items-center justify-between rounded-lg border border-[#e5e5ea] bg-[#f6f6f8] px-4 py-3">
                        <div>
                          <p className="text-[11px] font-medium text-[#6e6e77]">
                            Kombo&apos;s Call
                          </p>
                          <p className="font-display text-sm font-bold text-[#0d0d0f]">
                            {pick.marketPick}
                          </p>
                        </div>
                        {pick.odds && pick.odds !== "-" && (
                          <div className="text-right">
                            <p className="text-[11px] font-medium text-[#6e6e77]">Odds</p>
                            <p className="font-mono text-base font-bold text-[#7c3aed]">
                              @{pick.odds}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {pick.analysis && (
                      <p className="text-sm leading-relaxed text-[#44444c]">
                        {pick.analysis}
                      </p>
                    )}

                    {pick.linkUrl && (
                      <a
                        href={pick.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {pick.linkLabel || "Open Link / Slip"}
                      </a>
                    )}
                  </div>

                  {pick.postType === "pick" && (
                    <div className="mt-5 space-y-1.5 border-t border-dashed border-[#e5e5ea] pt-4">
                      <div className="flex items-center justify-between text-xs text-[#6e6e77]">
                        <span>Confidence</span>
                        <span className="font-mono font-semibold text-[#7c3aed]">
                          {pick.confidence}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f2f2f5]">
                        <div
                          className="h-full rounded-full bg-[#7c3aed]"
                          style={{ width: `${pick.confidence}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-xs text-[#6e6e77]">
        18+ only. Match picks reflect Kombo&apos;s personal football views and community slips—always
        play responsibly.
      </p>
    </div>
  );
}
