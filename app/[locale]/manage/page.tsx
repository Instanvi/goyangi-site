import { redirect } from "next/navigation";

/** Legacy lookup page — trips live on the signed-in account. */
export default async function ManageRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/account`);
}
