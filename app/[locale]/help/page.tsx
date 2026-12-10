import { getTranslations } from "next-intl/server";
import { WhatsappLogo, Phone, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";

export default async function HelpPage() {
  const t = await getTranslations("help");

  const faqs = [
    {
      q: "How do I pay with MTN MoMo or Orange Money?",
      a: "At checkout, select MTN Mobile Money or Orange Money and confirm your +237 phone number. You will receive a USSD prompt on your phone to approve the payment, and your QR ticket appears immediately.",
    },
    {
      q: "Can I choose my exact seat on the bus?",
      a: "Yes. Every trip on Bayline shows a live seat map (2x2 for VIP coaches, 2x3 for Standard buses) so you can pick your preferred window or aisle seat before paying.",
    },
    {
      q: "What if I need to change my travel date or cancel?",
      a: "Visit the 'My trips' page, enter your booking code and phone number, and reschedule for free up to 2 hours before departure or cancel for an 80% refund.",
    },
    {
      q: "Do I need to print my ticket?",
      a: "No printing required. Simply show the QR code on your phone (or share it to WhatsApp) at the operator's boarding counter.",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
        {t("title")}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
        {t("subtitle")}
      </p>

      <div className="mt-8 space-y-3">
        {faqs.map((faq) => (
          <details
            key={faq.q}
            className="group rounded-2xl border border-border bg-card p-5 shadow-xs"
          >
            <summary className="cursor-pointer list-none font-heading text-base font-bold text-foreground">
              {faq.q}
            </summary>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              {faq.a}
            </p>
          </details>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-border bg-primary-50/70 p-6 dark:bg-primary-950/40">
        <h2 className="font-heading text-xl font-bold text-foreground">
          {t("contactTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("contactSubtitle")}</p>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <a
            href="https://wa.me/237670000111"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center gap-2.5 rounded-xl bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-xs"
          >
            <WhatsappLogo size={20} weight="fill" className="text-[#16A34A]" />
            <span>{t("whatsapp")}</span>
          </a>
          <div className="flex min-h-[48px] items-center gap-2.5 rounded-xl bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-xs">
            <Phone size={20} weight="duotone" className="text-primary-500" />
            <span>{t("phone")}</span>
          </div>
          <div className="flex min-h-[48px] items-center gap-2.5 rounded-xl bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-xs">
            <EnvelopeSimple size={20} weight="duotone" className="text-primary-500" />
            <span>{t("email")}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
