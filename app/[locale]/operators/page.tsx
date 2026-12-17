import { permanentRedirect } from "next/navigation";

/** Operators directory removed from passenger nav — keep URL for old links. */
export default async function OperatorsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect(`/${locale}/routes`);
}
