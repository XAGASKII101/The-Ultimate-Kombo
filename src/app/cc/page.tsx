import { connection } from "next/server";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { isFirestoreSeeded, readStore } from "@/lib/store";
import { AdminStudioClient } from "@/components/AdminStudioClient";
import { StudioSkeleton } from "@/components/PageSkeletons";

async function ControlCenterContent() {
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

export default function ControlCenterPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          <Lock className="h-3.5 w-3.5" />
          Protected Control Center
        </div>
        <h1 className="font-display text-2xl font-bold text-[#0d0d0f] sm:text-3xl">
          Kombo Content Machine (/cc)
        </h1>
        <p className="max-w-2xl text-sm text-[#6e6e77]">
          Publish multi-platform reactions (TikTok, X, YouTube, Facebook), generate 6–15 min AI
          articles from transcripts with TTS narration, and manage picks &amp; All Access.
        </p>
      </div>

      <Suspense fallback={<StudioSkeleton />}>
        <ControlCenterContent />
      </Suspense>
    </div>
  );
}
