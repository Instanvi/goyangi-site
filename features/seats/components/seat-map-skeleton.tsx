import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function SeatBone({ className }: { className?: string }) {
  return (
    <Skeleton
      className={cn(
        "h-9 w-9 rounded-t-md rounded-b-sm sm:h-10 sm:w-10",
        className
      )}
    />
  );
}

/** Detailed bus-shaped seat map placeholder matching SeatMap layout. */
export function SeatMapSkeleton({
  rows = 10,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading seat map"
      className={cn(className)}
    >
      {/* Legend — categories first, then status */}
      <div className="mb-5 space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {[48, 56, 44].map((w, i) => (
            <div key={i} className="inline-flex items-center gap-1.5">
              <Skeleton className="size-1.5 rounded-full" />
              <Skeleton className="h-3" style={{ width: w }} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-border pt-3">
          {[72, 64, 56, 68, 60].map((w, i) => (
            <div key={i} className="inline-flex items-center gap-1.5">
              <Skeleton className="h-5 w-5 rounded-t-md rounded-b-sm" />
              <Skeleton className="h-3" style={{ width: w }} />
            </div>
          ))}
        </div>
        <Skeleton className="mx-auto h-3 w-36" />
      </div>

      {/* Bus body */}
      <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[320px]">
        <div
          aria-hidden
          className="absolute -left-3 top-10 h-3 w-4 rounded-l-md bg-neutral-300 sm:-left-4 sm:h-3.5 sm:w-5 dark:bg-neutral-700"
        />
        <div
          aria-hidden
          className="absolute -right-3 top-10 h-3 w-4 rounded-r-md bg-neutral-300 sm:-right-4 sm:h-3.5 sm:w-5 dark:bg-neutral-700"
        />
        <div
          aria-hidden
          className="absolute -left-1.5 top-24 h-10 w-2 rounded-sm bg-neutral-300 sm:top-28 sm:h-12 dark:bg-neutral-700"
        />
        <div
          aria-hidden
          className="absolute -right-1.5 top-24 h-10 w-2 rounded-sm bg-neutral-300 sm:top-28 sm:h-12 dark:bg-neutral-700"
        />
        <div
          aria-hidden
          className="absolute -left-1.5 bottom-16 h-10 w-2 rounded-sm bg-neutral-300 sm:bottom-20 sm:h-12 dark:bg-neutral-700"
        />
        <div
          aria-hidden
          className="absolute -right-1.5 bottom-16 h-10 w-2 rounded-sm bg-neutral-300 sm:bottom-20 sm:h-12 dark:bg-neutral-700"
        />

        <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-neutral-300 bg-neutral-50 px-3 pb-5 pt-4 sm:rounded-[2rem] sm:px-4 dark:border-neutral-700 dark:bg-neutral-900/60">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-dashed border-neutral-300 pb-3 dark:border-neutral-700">
            <Skeleton className="h-6 w-14 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>

          <div className="relative space-y-2 sm:space-y-2.5">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-1 left-1/2 w-5 -translate-x-1/2 rounded-sm bg-neutral-200/90 sm:w-6 dark:bg-neutral-800/90"
            />
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className="relative z-[1] flex items-center justify-center gap-2 sm:gap-2.5"
              >
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <SeatBone />
                  <SeatBone />
                </div>
                <Skeleton className="h-2.5 w-3 shrink-0 sm:w-4" />
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <SeatBone />
                  <SeatBone />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <span className="sr-only">Loading seat map…</span>
    </div>
  );
}

export function SeatSummarySkeleton() {
  return (
    <div
      aria-hidden
      className="sticky top-24 space-y-5 rounded-md border border-border p-6"
    >
      <div className="flex items-center gap-2.5 border-b border-border pb-5">
        <Skeleton className="size-10 shrink-0 rounded-md" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <div className="space-y-3">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center justify-between gap-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-24" />
        </div>
      </div>
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}
