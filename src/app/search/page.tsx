import { connection } from "next/server";
import { Suspense } from "react";
import { readStore } from "@/lib/store";
import { SearchResultsClient } from "@/components/SearchResultsClient";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

async function SearchContent({ searchParams }: SearchPageProps) {
  await connection();
  const params = await searchParams;
  const store = await readStore();
  return <SearchResultsClient store={store} initialQuery={params.q || ""} />;
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          Global Archive Search
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-4xl">
          Search Kombo
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-[#d8d8e0] bg-white p-8 text-sm text-[#6e6e77]">
            Searching archive...
          </div>
        }
      >
        <SearchContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
