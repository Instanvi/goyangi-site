import Link from "next/link";
import { Bus } from "@phosphor-icons/react/dist/ssr";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300">
        <Bus size={34} weight="duotone" />
      </span>
      <h1 className="mt-5 font-heading text-3xl font-extrabold text-foreground">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The route or page you&apos;re looking for doesn&apos;t exist. Let&apos;s get you back to searching buses.
      </p>
      <Link
        href="/en"
        className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600"
      >
        Back to Goyangi Home
      </Link>
    </main>
  );
}
