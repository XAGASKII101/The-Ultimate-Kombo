import { connection } from "next/server";
import { Suspense } from "react";
import { readStore } from "@/lib/store";
import { FolderCategory } from "@/lib/types";
import { ReactionVaultClient } from "@/components/ReactionVaultClient";

interface ReactionsPageProps {
  searchParams: Promise<{ category?: string; folder?: string }>;
}

async function ReactionsContent({ searchParams }: ReactionsPageProps) {
  await connection();
  const params = await searchParams;
  const store = await readStore();

  const validCategories = new Set(["all", "clubs", "countries", "competitions", "topics"]);
  const initialCategory = (
    params.category && validCategories.has(params.category) ? params.category : "all"
  ) as "all" | FolderCategory;

  const initialFolder = params.folder || "";

  return (
    <ReactionVaultClient
      reactions={store.reactions}
      customFolders={store.customFolders}
      initialCategory={initialCategory}
      initialFolder={initialFolder}
    />
  );
}

export default function ReactionsPage(props: ReactionsPageProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          YouTube Matchday Archive
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-4xl">
          Matchday Reactions
        </h1>
        <p className="max-w-2xl text-sm text-[#6e6e77]">
          Post-match reactions organized across clubs, countries, competitions, and banter topics.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-[#d8d8e0] bg-white p-8 text-sm text-[#6e6e77]">
            Loading Matchday Reactions...
          </div>
        }
      >
        <ReactionsContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
