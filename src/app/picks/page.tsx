import { connection } from "next/server";
import { Suspense } from "react";
import { readStore } from "@/lib/store";
import { PicksBoardClient } from "@/components/PicksBoardClient";

async function PicksContent() {
  await connection();
  const store = await readStore();
  return <PicksBoardClient picks={store.picks} nowIso={new Date().toISOString()} />;
}

export default function PicksPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          Daily Slip Board &amp; Telegram
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-4xl">
          Picks &amp; Community
        </h1>
        <p className="max-w-2xl text-sm text-[#6e6e77]">
          Live matchday slips, booking links, and community drops—auto-clearing after 24 hours
          unless marked as a longshot.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-[#d8d8e0] bg-white p-8 text-sm text-[#6e6e77]">
            Loading slip board...
          </div>
        }
      >
        <PicksContent />
      </Suspense>
    </div>
  );
}
