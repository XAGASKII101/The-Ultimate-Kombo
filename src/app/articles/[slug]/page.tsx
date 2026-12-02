import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, Calendar, Clock, Tv } from "lucide-react";
import { readStore } from "@/lib/store";
import { getEffectiveVideoSources } from "@/lib/video";
import { stripMarkdownForPlainText } from "@/lib/markdown";
import { ArticleAudioPlayer } from "@/components/ArticleAudioPlayer";
import { FolderBadge } from "@/components/FolderBadge";
import { MultiPlatformPlayer } from "@/components/MultiPlatformPlayer";
import { ArticleDetailSkeleton } from "@/components/PageSkeletons";
import { RichArticleBody } from "@/components/RichArticleBody";
import { TelegramIcon } from "@/components/SocialIcons";

interface ArticleDetailProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticleDetailProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const store = await readStore();
  const article = store.articles.find((a) => a.slug === slug);

  if (!article) {
    return {
      title: "Article Not Found | KOMBO",
    };
  }

  const coverImage = article.thumbnailUrl?.trim() || "/kombo-og-card.jpg";
  const isDefaultCard = coverImage === "/kombo-og-card.jpg";

  return {
    title: `${article.headline} | KOMBO`,
    description: article.excerpt,
    openGraph: {
      type: "article",
      siteName: "KOMBO",
      title: article.headline,
      description: article.excerpt,
      publishedTime: article.publishedAt,
      authors: [article.authorName],
      images: [
        isDefaultCard
          ? {
              url: coverImage,
              width: 1200,
              height: 630,
              alt: article.headline,
            }
          : {
              url: coverImage,
              alt: article.headline,
            },
      ],
    },
    twitter: {
      card: "summary_large_image",
      creator: "@ultimate_kombo",
      title: article.headline,
      description: article.excerpt,
      images: [coverImage],
    },
  };
}

async function ArticleDetailContent({ params }: ArticleDetailProps) {
  await connection();
  const { slug } = await params;
  const store = await readStore();
  const article = store.articles.find((a) => a.slug === slug);

  if (!article) {
    notFound();
  }

  const pairedReaction = store.reactions.find((r) => r.id === article.reactionId);
  const relatedArticles = store.articles
    .filter((a) => a.id !== article.id)
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/articles"
          className="inline-flex items-center gap-2 rounded-lg border border-[#d8d8e0] bg-white px-4 py-2 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Articles
        </Link>

        <Link
          href="/reactions"
          className="inline-flex items-center gap-2 rounded-lg border border-[#d8d8e0] bg-white px-4 py-2 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
        >
          <Tv className="h-3.5 w-3.5" />
          Matchday Reactions
        </Link>
      </div>

      {/* Dual-Screen Layout: Polished Article + Paired Reaction Video */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-12">
        {/* Left: Polished SEO Article */}
        <article className="min-w-0 max-w-full space-y-6 overflow-hidden rounded-xl border border-[#d8d8e0] bg-white p-5 sm:p-10 lg:col-span-7">
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {article.folderSlugs.map((folderSlug) => (
              <FolderBadge
                key={folderSlug}
                slug={folderSlug}
                customFolders={store.customFolders}
                size="md"
              />
            ))}
          </div>

          <h1 className="font-display break-words text-2xl font-bold leading-tight text-[#0d0d0f] [overflow-wrap:anywhere] sm:text-4xl">
            {article.headline}
          </h1>

          <p className="break-words border-l-2 border-[#7c3aed] pl-4 text-justify text-base font-medium leading-relaxed text-[#44444c] [hyphens:auto] [overflow-wrap:anywhere] [text-align-last:left]">
            {article.excerpt}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-dashed border-[#e5e5ea] py-3.5 text-xs text-[#6e6e77]">
            <span>
              By <strong className="text-[#0d0d0f]">{article.authorName}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#7c3aed]" />
              {new Date(article.publishedAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#7c3aed]" />
              {article.readMinutes} min read
            </span>
          </div>

          {/* Free Text-to-Speech Audio Player */}
          <ArticleAudioPlayer
            title={article.headline}
            text={stripMarkdownForPlainText(article.bodyParagraphs.join("\n\n"))}
            label={`Listen to Article (${article.readMinutes} min read)`}
          />

          <RichArticleBody paragraphs={article.bodyParagraphs} />

          {/* Bottom Telegram Funnel */}
          <div className="mt-8 rounded-xl border border-[#27272f] bg-[#0d0d0f] p-6 text-white">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#c4b5fd]">
                  Daily Match Calls
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  Join Kombo&apos;s inner circle on Telegram for pre-match slips and live calls.
                </p>
              </div>
              <Link
                href="/picks"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#7c3aed] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9]"
              >
                <TelegramIcon className="h-3.5 w-3.5" />
                Picks &amp; Telegram
              </Link>
            </div>
          </div>
        </article>

        {/* Right: Sticky Paired Multi-Platform Reaction Video */}
        <aside className="min-w-0 max-w-full lg:col-span-5">
          <div className="sticky top-24 min-w-0 space-y-5 overflow-hidden rounded-xl border border-[#d8d8e0] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-dashed border-[#e5e5ea] pb-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0d0d0f]">
                <span className="h-2 w-2 rounded-xs bg-[#7c3aed]" />
                Original Reaction Video
              </span>
              {pairedReaction && (
                <span className="font-mono text-xs text-[#6e6e77]">
                  {pairedReaction.durationLabel}
                </span>
              )}
            </div>

            <MultiPlatformPlayer
              sources={getEffectiveVideoSources(pairedReaction || article)}
              title={pairedReaction?.title || article.headline}
              thumbnailUrl={article.thumbnailUrl}
              durationLabel={pairedReaction?.durationLabel}
            />

            {pairedReaction && (
              <div className="space-y-1.5 border-t border-dashed border-[#e5e5ea] pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7c3aed]">
                  {pairedReaction.matchLabel}
                </p>
                <h3 className="font-display text-base font-bold leading-snug text-[#0d0d0f]">
                  {pairedReaction.title}
                </h3>
                <p className="text-justify text-xs leading-relaxed text-[#6e6e77] [text-align-last:left]">
                  {pairedReaction.summary}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* More Editorial Takes */}
      {relatedArticles.length > 0 && (
        <section className="mt-14 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0d0d0f]">
            More From Kombo Editorial
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.id}
                href={`/articles/${rel.slug}`}
                className="group min-w-0 rounded-xl border border-[#d8d8e0] bg-white p-5 transition-colors hover:border-[#7c3aed]"
              >
                <p className="text-xs text-[#6e6e77]">{rel.readMinutes} min read</p>
                <h3 className="font-display mt-1.5 break-words text-sm font-bold leading-snug text-[#0d0d0f] transition-colors group-hover:text-[#7c3aed]">
                  {rel.headline}
                </h3>
                <p className="mt-1.5 line-clamp-2 break-words text-justify text-xs text-[#6e6e77] [text-align-last:left]">
                  {rel.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ArticleDetailPage(props: ArticleDetailProps) {
  return (
    <Suspense fallback={<ArticleDetailSkeleton />}>
      <ArticleDetailContent params={props.params} />
    </Suspense>
  );
}
