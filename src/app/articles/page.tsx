import { connection } from "next/server";
import { Suspense } from "react";
import { readStore } from "@/lib/store";
import { ArticlesListClient } from "@/components/ArticlesListClient";
import { ArticlesSkeleton } from "@/components/PageSkeletons";

async function ArticlesContent() {
  await connection();
  const store = await readStore();
  return (
    <ArticlesListClient
      articles={store.articles}
      customFolders={store.customFolders}
    />
  );
}

export default function ArticlesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          Editorial Desk
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-4xl">
          Articles
        </h1>
        <p className="max-w-2xl text-sm text-[#6e6e77]">
          Kombo&apos;s matchday reactions refined into clean football breakdowns alongside the
          original video.
        </p>
      </div>

      <Suspense fallback={<ArticlesSkeleton />}>
        <ArticlesContent />
      </Suspense>
    </div>
  );
}
