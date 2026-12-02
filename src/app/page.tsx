import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, ChevronRight, Headphones } from "lucide-react";
import { readStore } from "@/lib/store";
import { mergeAllFolders } from "@/lib/folders";
import { HeroReactionCarousel } from "@/components/HeroReactionCarousel";
import { FolderBadge } from "@/components/FolderBadge";
import { FolderCrest } from "@/components/FolderCrest";
import { MediaThumb } from "@/components/MediaThumb";
import { HomeSkeleton } from "@/components/PageSkeletons";
import { TelegramIcon } from "@/components/SocialIcons";
import { ReactionItem } from "@/lib/types";

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

async function HomeContent() {
  await connection();
  const store = await readStore();

  const slotMap = new Map<number, ReactionItem>();
  for (const rx of store.reactions) {
    if (rx.heroSlot === 1 || rx.heroSlot === 2 || rx.heroSlot === 3) {
      if (!slotMap.has(rx.heroSlot)) slotMap.set(rx.heroSlot, rx);
    }
  }
  const usedIds = new Set(Array.from(slotMap.values()).map((r) => r.id));
  const remaining = store.reactions.filter((r) => !usedIds.has(r.id));
  const heroSlides: ReactionItem[] = [];
  for (const slot of [1, 2, 3]) {
    const pinned = slotMap.get(slot);
    if (pinned) {
      heroSlides.push(pinned);
    } else if (remaining.length > 0) {
      heroSlides.push(remaining.shift()!);
    }
  }

  const latestArticles = store.articles.slice(0, 3);
  const latestAccess = store.allAccess[0];
  const latestPodcast = store.podcasts[0];

  const folderCounts = store.reactions.reduce<Record<string, number>>((acc, rx) => {
    for (const slug of rx.folderSlugs) {
      acc[slug] = (acc[slug] || 0) + 1;
    }
    return acc;
  }, {});

  const activeClubAndCountryFolders = mergeAllFolders(store.customFolders)
    .filter(
      (f) =>
        (f.category === "clubs" || f.category === "countries") &&
        (folderCounts[f.slug] || 0) > 0
    )
    .sort((a, b) => (folderCounts[b.slug] || 0) - (folderCounts[a.slug] || 0))
    .slice(0, 8);

  return (
    <div>
      {/* 1. FULL-BLEED WEBSITE STADIUM HERO: 3-Slide Matchday Carousel */}
      <HeroReactionCarousel
        slides={heroSlides}
        customFolders={store.customFolders}
      />

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-10 lg:px-8">
        {/* 2. BROWSE BY CLUB & COUNTRY */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 px-1">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="h-px w-5 bg-[#d8d8e0]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6e6e77]">
                  Follow Your Side
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#0d0d0f] sm:text-3xl">
                Find your <span className="text-[#7c3aed]">club &amp; country.</span>
              </h2>
              <p className="text-xs text-[#6e6e77] sm:text-sm">
                The clubs, countries, and competitions we keep coming back to.
              </p>
            </div>
            <Link
              href="/reactions"
              className="inline-flex items-center gap-1.5 border-b border-[#0d0d0f] pb-1 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:text-[#7c3aed]"
            >
              See all teams <ArrowRight className="h-3.5 w-3.5 text-[#7c3aed]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {activeClubAndCountryFolders.map((folder) => {
              const count = folderCounts[folder.slug] || 0;
              return (
                <Link
                  key={folder.slug}
                  href={`/reactions?category=${folder.category}&folder=${folder.slug}`}
                  className="group flex items-center justify-between gap-3 rounded-lg border border-[#d8d8e0] bg-white p-3.5 transition-all hover:border-[#7c3aed] hover:shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#e5e5ea] bg-[#f6f6f8] p-1.5">
                      <FolderCrest folder={folder} size="md" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#0d0d0f] group-hover:text-[#7c3aed]">
                        {folder.name}
                      </h3>
                      <p className="text-xs text-[#6e6e77]">
                        {count} {count === 1 ? "video" : "videos"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#a1a1aa] transition-transform group-hover:translate-x-0.5 group-hover:text-[#7c3aed]" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. FRESH FROM THE DESK */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4 px-1">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0d0d0f] sm:text-xl">
                Fresh From The Desk
              </h2>
              <p className="text-xs text-[#6e6e77]">
                Polished breakdowns paired with Kombo&apos;s matchday reactions
              </p>
            </div>
            <Link
              href="/articles"
              className="inline-flex items-center gap-1 rounded-lg border border-[#d8d8e0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:text-[#7c3aed]"
            >
              All articles <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {latestArticles.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#d8d8e0] bg-white transition-all hover:border-[#7c3aed] hover:shadow-xs"
              >
                <div>
                  <Link
                    href={`/articles/${article.slug}`}
                    className="relative block aspect-video overflow-hidden bg-[#0d0d0f]"
                  >
                    <MediaThumb
                      src={article.thumbnailUrl}
                      alt={article.headline}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-2.5 left-2.5 rounded-md border border-black/10 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0d0d0f] shadow-2xs">
                      Video + Article
                    </span>
                  </Link>

                  <div className="space-y-2.5 p-5">
                    <div className="flex flex-wrap gap-1.5">
                      {article.folderSlugs.slice(0, 2).map((slug) => (
                        <FolderBadge
                          key={slug}
                          slug={slug}
                          customFolders={store.customFolders}
                        />
                      ))}
                    </div>
                    <Link href={`/articles/${article.slug}`}>
                      <h3 className="font-display text-base font-bold leading-snug text-[#0d0d0f] group-hover:text-[#7c3aed]">
                        {article.headline}
                      </h3>
                    </Link>
                    <p className="line-clamp-2 text-justify text-xs leading-relaxed text-[#6e6e77] [text-align-last:left]">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-[#e5e5ea] px-5 py-3 text-xs text-[#6e6e77]">
                  <span>
                    {formatShortDate(article.publishedAt)} · {article.readMinutes} min read
                  </span>
                  <Link
                    href={`/articles/${article.slug}`}
                    className="font-semibold text-[#7c3aed] hover:underline"
                  >
                    Read →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4. ALL ACCESS & PODCAST SPLIT */}
        <section className="grid gap-4 lg:grid-cols-2">
          {latestAccess && (
            <div className="group flex flex-col overflow-hidden rounded-xl border border-[#d8d8e0] bg-white">
              <div className="relative h-56 w-full overflow-hidden bg-[#0d0d0f]">
                <MediaThumb
                  src={latestAccess.imageUrl}
                  alt={latestAccess.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute left-4 top-4 rounded-md border border-black/10 bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#0d0d0f]">
                  All Access · VIP &amp; Stadiums
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#6e6e77]">
                    {latestAccess.location} · {latestAccess.eventDate}
                  </p>
                  <h3 className="font-display text-lg font-bold leading-snug text-[#0d0d0f]">
                    {latestAccess.title}
                  </h3>
                  <p className="line-clamp-2 text-sm text-[#6e6e77]">
                    {latestAccess.caption}
                  </p>
                </div>
                <Link
                  href="/all-access?tab=access"
                  className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#0d0d0f] hover:bg-[#0d0d0f] hover:text-white"
                >
                  Explore All Access
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}

          {latestPodcast && (
            <div className="group flex flex-col overflow-hidden rounded-xl border border-[#d8d8e0] bg-white">
              <div className="relative h-56 w-full overflow-hidden bg-[#0d0d0f]">
                <MediaThumb
                  src={latestPodcast.thumbnailUrl}
                  alt={latestPodcast.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#0d0d0f]/90 px-3 py-1 text-[11px] font-semibold text-white">
                  <Headphones className="h-3 w-3 text-[#c4b5fd]" />
                  The Podcast · EP {latestPodcast.episodeNumber}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#6e6e77]">
                    {latestPodcast.durationLabel} · {latestPodcast.guestName || "Long-Form Banter"}
                  </p>
                  <h3 className="font-display text-lg font-bold leading-snug text-[#0d0d0f]">
                    {latestPodcast.title}
                  </h3>
                  <p className="line-clamp-2 text-sm text-[#6e6e77]">
                    {latestPodcast.description}
                  </p>
                </div>
                <Link
                  href="/all-access?tab=podcast"
                  className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                >
                  Watch &amp; Listen
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 5. INNER CIRCLE (STADIUM BACKDROP + PURPLE TOUCH) + ABOUT STRIP */}
        <section className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-[#27272f] bg-[#0d0d0f] p-6 text-white sm:p-9">
            <img
              src="/images/etihad.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0d0f]/95 via-[#0d0d0f]/85 to-[#2e1065]/75"
            />

            <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-2.5">
                <img
                  src="/kombo-logo.png"
                  alt="KOMBO"
                  className="h-5 w-auto opacity-95"
                />
                <h2 className="font-display text-xl font-bold leading-tight sm:text-2xl">
                  Get Kombo&apos;s Daily Picks &amp; Live Calls on Telegram
                </h2>
                <p className="text-sm leading-relaxed text-zinc-300">
                  Follow the daily slip board directly on the site or jump straight into the official
                  Telegram channel before kickoff.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <a
                  href="https://t.me/ultimatekombo"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
                >
                  <TelegramIcon className="h-4 w-4" />
                  Join Telegram
                </a>
                <Link
                  href="/picks"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 py-3 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/20"
                >
                  Slip Board
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#d8d8e0] bg-white p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-[#0d0d0f]">
                  Obi Kevin Nduka — &ldquo;Ultimate Kombo&rdquo;
                </h3>
                <span className="rounded-md border border-[#7c3aed]/25 bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#6d28d9]">
                  Ligue 1 &amp; 1xBet Partner
                </span>
              </div>
              <p className="max-w-2xl text-xs leading-relaxed text-[#6e6e77] sm:text-sm">
                Football creator, matchday reactor, and media personality connecting stadium energy
                from Lagos to Barcelona, Paris, and London.
              </p>
            </div>
            <Link
              href="/about"
              className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#0d0d0f] hover:bg-[#0d0d0f] hover:text-white"
            >
              Full Bio &amp; Bookings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
