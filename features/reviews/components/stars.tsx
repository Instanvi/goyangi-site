import { Star } from "@phosphor-icons/react";

export function Stars({ rating, label, size = 14 }: { rating: number; label: string; size?: number }) {
  return (
    <span role="img" aria-label={label} className="inline-flex gap-0.5 text-amber-500">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} weight={n <= rating ? "fill" : "regular"} aria-hidden="true" />
      ))}
    </span>
  );
}
