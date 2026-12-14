import Image from "next/image";
import { cn } from "@/lib/utils";

/** Canonical Goyanki mark used when an operator has no logo. */
export const GOYANKI_LOGO_SRC = "/brand/goyankilogo.png";

interface OperatorLogoProps {
  name: string;
  logo?: string | null;
  size?: number;
  className?: string;
}

/**
 * Operator brand mark. Falls back to the Goyanki logo when the agency
 * has not uploaded one (placeholder, not initials).
 */
export function OperatorLogo({
  name,
  logo,
  size = 40,
  className,
}: OperatorLogoProps) {
  const src = logo?.trim() ? logo.trim() : GOYANKI_LOGO_SRC;
  const isFallback = !logo?.trim();

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-lg bg-card ring-1 ring-border",
        className
      )}
      style={{ width: size, height: size }}
      title={isFallback ? `${name} · Goyanki` : name}
    >
      <Image
        src={src}
        alt={isFallback ? "Goyanki" : `${name} logo`}
        width={size}
        height={size}
        className={cn(
          "h-full w-full object-contain",
          isFallback ? "p-1.5" : "p-1"
        )}
        unoptimized
      />
    </span>
  );
}
