import Image from "next/image";
import { cn } from "@/lib/utils";

interface OperatorLogoProps {
  name: string;
  logo?: string | null;
  size?: number;
  className?: string;
}

function initialsFromName(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Renders org logo from the organizations API, or name initials as fallback. */
export function OperatorLogo({
  name,
  logo,
  size = 40,
  className,
}: OperatorLogoProps) {
  const initials = initialsFromName(name);

  if (logo) {
    return (
      <span
        className={cn(
          "relative inline-flex shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-border",
          className
        )}
        style={{ width: size, height: size }}
      >
        <Image
          src={logo}
          alt={`${name} logo`}
          width={size}
          height={size}
          className="h-full w-full object-contain p-1"
          unoptimized
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg bg-primary-500 text-xs font-extrabold text-white shadow-xs",
        className
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
