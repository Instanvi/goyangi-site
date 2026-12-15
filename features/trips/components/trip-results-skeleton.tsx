import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function TripCardSkeleton({ className }: { className?: string }) {
  return (
    <article
      aria-hidden
      className={cn(
        "overflow-hidden rounded-[5px] border border-border bg-white shadow-sm dark:border-neutral-800 dark:bg-card",
        className
      )}
    >
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[175px_1fr_185px] lg:items-center lg:gap-0">
        {/* Operator */}
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-center lg:pr-4">
          <div className="flex items-center gap-2.5 lg:flex-col lg:items-start lg:gap-1.5">
            <Skeleton className="h-10 w-12 shrink-0 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="size-3 rounded-full" />
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-3 w-8" />
              </div>
            </div>
          </div>
          <div className="flex gap-1 lg:hidden">
            <Skeleton className="h-5 w-16 rounded" />
          </div>
        </div>

        {/* Times + route line */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 lg:px-5">
          <div className="min-w-0 space-y-1.5">
            <Skeleton className="h-7 w-16 sm:h-8" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>

          <div className="flex w-max shrink-0 flex-col items-center px-0.5">
            <Skeleton className="h-3 w-28" />
            <div className="my-1.5 flex w-[7.5rem] items-center sm:w-36">
              <Skeleton className="size-2 shrink-0 rounded-full" />
              <Skeleton className="mx-0 h-[2px] flex-1 rounded-none" />
              <Skeleton className="mx-1 size-3.5 shrink-0 rounded-sm" />
              <Skeleton className="h-[2px] flex-1 rounded-none" />
              <Skeleton className="size-2 shrink-0 rounded-full" />
            </div>
            <Skeleton className="h-5 w-24 rounded" />
          </div>

          <div className="min-w-0 space-y-1.5 text-right">
            <Skeleton className="ml-auto h-7 w-16 sm:h-8" />
            <Skeleton className="ml-auto h-3.5 w-24" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-3 lg:flex-col lg:items-end lg:justify-center lg:gap-2.5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="space-y-1.5 lg:w-full lg:text-right">
            <Skeleton className="h-7 w-28 sm:h-8 lg:ml-auto" />
            <Skeleton className="h-3 w-14 lg:ml-auto" />
          </div>
          <Skeleton className="h-11 w-32 rounded-lg lg:w-full" />
        </div>
      </div>

      {/* Footer strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/70 px-4 py-2.5 dark:border-neutral-800 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 shrink-0 rounded-full" />
            <Skeleton className="h-3.5 w-40 max-w-[50vw]" />
          </div>
          <div className="hidden items-center gap-2.5 xl:flex">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-14" />
            <Skeleton className="h-3.5 w-12" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Skeleton className="h-5 w-12 rounded" />
          <Skeleton className="h-5 w-16" />
        </div>
      </div>
    </article>
  );
}

function ConnectionCardSkeleton({ className }: { className?: string }) {
  return (
    <article
      aria-hidden
      className={cn(
        "overflow-hidden rounded-[5px] border border-border bg-white shadow-sm dark:border-neutral-800 dark:bg-card",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Skeleton className="size-4 shrink-0 rounded" />
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3.5 w-40 max-w-[40%]" />
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Skeleton className="size-6 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-12" />
              <Skeleton className="size-3.5 rounded" />
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
          <div className="flex items-center gap-3">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </div>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <Skeleton className="h-6 w-28 sm:ml-auto" />
          <Skeleton className="h-3 w-24 sm:ml-auto" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-36" />
        </div>
      </div>
    </article>
  );
}

function DateStripSkeleton({ count = 7 }: { count?: number }) {
  return (
    <div
      aria-hidden
      className="mb-6 flex items-center gap-2"
    >
      <Skeleton className="h-14 w-9 shrink-0 rounded-lg" />
      <div className="no-scrollbar grid flex-1 auto-cols-[minmax(108px,1fr)] grid-flow-col gap-2 overflow-x-auto py-0.5">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "flex min-h-[58px] flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 shadow-xs",
              i === 3 && "border-primary-200 ring-1 ring-primary-100 dark:border-primary-900 dark:ring-primary-950"
            )}
          >
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3.5 w-16" />
          </div>
        ))}
      </div>
      <Skeleton className="h-14 w-9 shrink-0 rounded-lg" />
    </div>
  );
}

function FilterPanelSkeleton() {
  return (
    <div aria-hidden className="space-y-5">
      <div>
        <Skeleton className="h-3.5 w-16" />
        <div className="mt-2 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex min-h-[32px] items-center gap-2.5">
              <Skeleton className="size-4 shrink-0 rounded-sm" />
              <Skeleton className="h-3.5 w-28" />
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <Skeleton className="h-3.5 w-24" />
        <div className="mt-2 flex gap-2">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <Skeleton className="h-3.5 w-20" />
        <div className="mt-2 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex min-h-[32px] items-center gap-2.5">
              <Skeleton className="size-4 shrink-0 rounded-sm" />
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3 w-8" />
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-20" />
        </div>
        <Skeleton className="mt-3 h-2 w-full rounded-full" />
      </div>

      <div className="border-t border-border pt-4">
        <Skeleton className="h-3.5 w-20" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[52, 64, 44, 72, 56, 48].map((w, i) => (
            <Skeleton
              key={i}
              className="h-8 rounded-full"
              style={{ width: w }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ResultsListSkeleton({
  tripCount = 5,
  showConnection = true,
}: {
  tripCount?: number;
  showConnection?: boolean;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading trip results"
      className="space-y-6"
    >
      <div className="space-y-3.5">
        {Array.from({ length: tripCount }).map((_, i) => (
          <TripCardSkeleton
            key={i}
            className={cn(i > 0 && "opacity-95", i > 2 && "opacity-80")}
          />
        ))}
      </div>

      {showConnection ? (
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-52" />
          </div>
          <ConnectionCardSkeleton />
          <ConnectionCardSkeleton className="opacity-85" />
        </div>
      ) : null}

      <span className="sr-only">Loading trip results…</span>
    </div>
  );
}

export {
  TripCardSkeleton,
  ConnectionCardSkeleton,
  DateStripSkeleton,
  FilterPanelSkeleton,
  ResultsListSkeleton,
};
