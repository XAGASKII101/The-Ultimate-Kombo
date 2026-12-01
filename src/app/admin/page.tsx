import { connection } from "next/server";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { isFirestoreSeeded, readStore } from "@/lib/store";
import { AdminStudioClient } from "@/components/AdminStudioClient";

async function AdminContent() {
  await connection();
  const [store, firestoreSeeded] = await Promise.all([
    readStore(),
    isFirestoreSeeded(),
  ]);
  return (
    <AdminStudioClient
      initialStore={store}
      initialFirestoreSeeded={firestoreSeeded}
      nowIso={new Date().toISOString()}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          <Lock className="h-3.5 w-3.5" />
          Hidden Media Team Studio
        </div>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-3xl">
          Kombo Content Machine (/admin)
        </h1>
        <p className="max-w-2xl text-sm text-[#6e6e77]">
          Publish reactions into the 3-slide Home Hero and Smart Folders in one click, post
          24-hour or longshot picks &amp; community drops, and manage All Access &amp; Podcast.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border border-[#d8d8e0] bg-white p-8 text-sm text-[#6e6e77]">
            Loading Media Team Studio...
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}
