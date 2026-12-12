import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  /** White foot on a brand-red or other dark surface. */
  onBrand?: boolean;
}

export function BrandMark({ className, onBrand = false }: BrandMarkProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/emptyfood.png"
      alt=""
      width={40}
      height={40}
      aria-hidden="true"
      className={cn(
        "object-contain",
        onBrand
          ? "mix-blend-lighten"
          : "mix-blend-multiply invert dark:invert-0 dark:mix-blend-lighten",
        className
      )}
    />
  );
}
