import { getTranslations } from "next-intl/server";
import { Accordion } from "@/components/ui/faq-accordion";

export async function HomeFaq() {
  const t = await getTranslations("home");

  const items = [
    { title: t("faq1Q"), content: t("faq1A") },
    { title: t("faq2Q"), content: t("faq2A") },
    { title: t("faq3Q"), content: t("faq3A") },
    { title: t("faq4Q"), content: t("faq4A") },
    { title: t("faq5Q"), content: t("faq5A") },
    { title: t("faq6Q"), content: t("faq6A") },
    { title: t("faq7Q"), content: t("faq7A") },
    { title: t("faq8Q"), content: t("faq8A") },
    { title: t("faq9Q"), content: t("faq9A") },
    { title: t("faq10Q"), content: t("faq10A") },
  ];

  return (
    <section
      id="faq"
      className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
        {t("faqTitle")}
      </h2>
      <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
        {t("faqSubtitle")}
      </p>

      <div className="mt-8">
        <Accordion items={items} />
      </div>
    </section>
  );
}
