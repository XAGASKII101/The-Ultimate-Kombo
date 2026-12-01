import { connection } from "next/server";
import { Suspense } from "react";
import { readStore } from "@/lib/store";
import { AllAccessHubClient } from "@/components/AllAccessHubClient";

async function AllAccessHubContent() {
  await connection();
  const store = await readStore();
  return (
    <AllAccessHubClient
      items={store.allAccess}
      episodes={store.podcasts}
    />
  );
}

export default function AllAccessPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          VIP Access &amp; Podcast
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-4xl">
          All Access &amp; Podcast
        </h1>
        <p className="max-w-2xl text-sm text-[#6e6e77]">
          Stadium tours, footballer &amp; celebrity linkups, and long-form podcast debates in one
          place.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-[#d8d8e0] bg-white p-8 text-sm text-[#6e6e77]">
            Loading All Access &amp; Podcast...
          </div>
        }
      >
        <AllAccessHubContent />
      </Suspense>
    </div>
  );
}
