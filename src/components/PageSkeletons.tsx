export function HomeSkeleton() {
  return (
    <div>
      <section className="w-full border-b border-[#e5e5ea] bg-[#0d0d0f]">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
          <div className="overflow-hidden rounded-xl border border-white/15 bg-white/5 p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
              <div className="h-5 w-40 animate-pulse rounded-md bg-white/15" />
              <div className="h-7 w-28 animate-pulse rounded-md bg-white/10" />
            </div>
            <div className="grid items-center gap-7 lg:grid-cols-12">
              <div className="aspect-video w-full animate-pulse rounded-lg bg-white/10 lg:col-span-7" />
              <div className="space-y-4 lg:col-span-5">
                <div className="flex gap-2">
                  <div className="h-6 w-24 animate-pulse rounded-md bg-white/15" />
                  <div className="h-6 w-28 animate-pulse rounded-md bg-white/10" />
                </div>
                <div className="h-8 w-5/6 animate-pulse rounded-md bg-white/15" />
                <div className="h-4 w-full animate-pulse rounded-md bg-white/10" />
                <div className="h-4 w-3/4 animate-pulse rounded-md bg-white/10" />
                <div className="h-10 w-36 animate-pulse rounded-lg bg-[#7c3aed]/40" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-lg border border-[#d8d8e0] bg-white p-3.5"
            >
              <div className="h-10 w-10 animate-pulse rounded-md bg-[#f2f2f5]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-24 animate-pulse rounded-sm bg-[#e5e5ea]" />
                <div className="h-3 w-14 animate-pulse rounded-sm bg-[#f2f2f5]" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-[#d8d8e0] bg-white"
            >
              <div className="aspect-video w-full animate-pulse bg-[#e5e5ea]" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-28 animate-pulse rounded-md bg-[#f2f2f5]" />
                <div className="h-5 w-full animate-pulse rounded-md bg-[#e5e5ea]" />
                <div className="h-4 w-2/3 animate-pulse rounded-md bg-[#f2f2f5]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReactionsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="h-10 flex-1 animate-pulse rounded-lg bg-[#f2f2f5]" />
          <div className="h-10 w-44 animate-pulse rounded-lg bg-[#f2f2f5]" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-7 w-24 animate-pulse rounded-md bg-[#f2f2f5]"
            />
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-[#d8d8e0] bg-white"
          >
            <div className="aspect-video w-full animate-pulse bg-[#e5e5ea]" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-32 animate-pulse rounded-md bg-[#f2f2f5]" />
              <div className="h-5 w-4/5 animate-pulse rounded-md bg-[#e5e5ea]" />
              <div className="h-4 w-full animate-pulse rounded-md bg-[#f2f2f5]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArticlesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-xl border border-[#d8d8e0] bg-white p-5">
        <div className="h-10 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-7 w-24 animate-pulse rounded-md bg-[#f2f2f5]"
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="grid overflow-hidden rounded-xl border border-[#d8d8e0] bg-white md:grid-cols-12"
          >
            <div className="aspect-video animate-pulse bg-[#e5e5ea] md:col-span-4 md:aspect-auto" />
            <div className="space-y-3 p-6 md:col-span-8">
              <div className="h-5 w-36 animate-pulse rounded-md bg-[#f2f2f5]" />
              <div className="h-6 w-3/4 animate-pulse rounded-md bg-[#e5e5ea]" />
              <div className="h-4 w-full animate-pulse rounded-md bg-[#f2f2f5]" />
              <div className="h-4 w-1/2 animate-pulse rounded-md bg-[#f2f2f5]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArticleDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex justify-between">
        <div className="h-9 w-36 animate-pulse rounded-lg bg-[#e5e5ea]" />
        <div className="h-9 w-40 animate-pulse rounded-lg bg-[#e5e5ea]" />
      </div>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 rounded-xl border border-[#d8d8e0] bg-white p-6 sm:p-10 lg:col-span-7">
          <div className="h-6 w-36 animate-pulse rounded-md bg-[#f2f2f5]" />
          <div className="h-10 w-5/6 animate-pulse rounded-md bg-[#e5e5ea]" />
          <div className="h-20 w-full animate-pulse rounded-lg bg-[#f6f6f8]" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-4 w-full animate-pulse rounded-sm bg-[#f2f2f5]"
            />
          ))}
        </div>
        <div className="lg:col-span-5">
          <div className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-5">
            <div className="h-5 w-40 animate-pulse rounded-md bg-[#f2f2f5]" />
            <div className="aspect-video w-full animate-pulse rounded-lg bg-[#e5e5ea]" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PicksSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-44 w-full animate-pulse rounded-xl bg-[#0d0d0f]/90" />
      <div className="h-14 w-full animate-pulse rounded-xl border border-[#d8d8e0] bg-white" />
      <div className="grid gap-5 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6"
          >
            <div className="flex justify-between">
              <div className="h-6 w-48 animate-pulse rounded-md bg-[#e5e5ea]" />
              <div className="h-6 w-20 animate-pulse rounded-md bg-[#f2f2f5]" />
            </div>
            <div className="h-14 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
            <div className="h-4 w-3/4 animate-pulse rounded-sm bg-[#f2f2f5]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AllAccessSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-16 w-full animate-pulse rounded-xl border border-[#d8d8e0] bg-white" />
      <div className="rounded-xl border border-[#d8d8e0] bg-white p-6">
        <div className="grid items-center gap-7 lg:grid-cols-12">
          <div className="aspect-video w-full animate-pulse rounded-lg bg-[#e5e5ea] lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-6 w-32 animate-pulse rounded-md bg-[#f2f2f5]" />
            <div className="h-8 w-4/5 animate-pulse rounded-md bg-[#e5e5ea]" />
            <div className="h-24 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SearchSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-16 w-full animate-pulse rounded-xl border border-[#d8d8e0] bg-white" />
      <div className="space-y-3 rounded-xl border border-[#d8d8e0] bg-white p-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-16 w-full animate-pulse rounded-lg bg-[#f2f2f5]"
          />
        ))}
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-14 w-full animate-pulse rounded-xl border border-[#d8d8e0] bg-white" />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6 lg:col-span-7">
          <div className="h-7 w-56 animate-pulse rounded-md bg-[#e5e5ea]" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
          <div className="h-28 w-full animate-pulse rounded-lg bg-[#f2f2f5]" />
          <div className="h-44 w-full animate-pulse rounded-lg bg-[#f6f6f8]" />
        </div>
        <div className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6 lg:col-span-5">
          <div className="h-6 w-48 animate-pulse rounded-md bg-[#e5e5ea]" />
          <div className="h-48 w-full animate-pulse rounded-lg bg-[#f6f6f8]" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-[#7c3aed]/35" />
        </div>
      </div>
    </div>
  );
}
