import Link from "next/link";
import { Bus, type Icon } from "@phosphor-icons/react";

interface EmptyAccountStateProps {
  title: string;
  subtitle?: string;
  ctaLabel: string;
  href: string;
  icon?: Icon;
}

export function EmptyAccountState({
  title,
  subtitle,
  ctaLabel,
  href,
  icon: Icon = Bus,
}: EmptyAccountStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-10 text-center">
      <Icon size={34} className="text-muted-foreground" />
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      {subtitle ? (
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
      ) : null}
      <Link
        href={href}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white hover:bg-primary-600"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
