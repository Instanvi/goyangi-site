import { Link } from "@/i18n/routing";
import { BrandMark } from "@/components/brand/BrandMark";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-4 text-center">
      <BrandMark className="h-14 w-14" />
      <h1 className="mt-5 font-heading text-3xl font-medium text-foreground">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The route or page you&apos;re looking for doesn&apos;t exist. Let&apos;s get you back to searching buses.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
      >
        Back to Goyanki Home
      </Link>
    </main>
  );
}
