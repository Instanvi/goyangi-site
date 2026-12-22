import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  WhatsappLogo,
  Phone,
  EnvelopeSimple,
  Headset,
  MagnifyingGlass,
  CreditCard,
  Ticket,
  ArrowsClockwise,
  Question,
  ChatCircleDots,
  CheckCircle,
  ClockCountdown,
} from "@phosphor-icons/react/dist/ssr";
import { Accordion } from "@/components/ui/faq-accordion";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  jsonLdScript,
  seoKeywords,
  siteUrl,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });

  return buildPageMetadata({
    locale,
    path: "/help",
    title: t("title"),
    description: t("subtitle"),
    keywords: seoKeywords(locale),
  });
}

export default async function HelpPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isFr = locale === "fr";
  const base = siteUrl();
  const t = await getTranslations("help");

  const bookingFaqs = [
    {
      title: "What is the difference between a booking and a reservation?",
      content: "A booking means you pay the full ticket fare right now and receive a confirmed QR ticket immediately after payment settles. You have a 15-minute payment window to approve MoMo, Orange Money, or card — if payment fails or times out, the seat is released. A reservation holds your seat so you can pay the fare later (available when departure is at least 24 hours away). You pay only the operator's reservation fee (which can be 0) and confirm your ticket before the hold expires from Account → Reservations or Manage booking.",
    },
    {
      title: "Why can I only book, or only reserve, some trips?",
      content: "Booking (pay now for an instant QR ticket) and reserving (pay a deposit, fare later) are separate buttons on each trip card. Reservations close 24 hours before departure. If the departure terminal is offline, same-day trips cannot be booked online, but later days can. If the station is closed, only reservations are offered.",
    },
    {
      title: "How do I book a bus ticket on Goyanki?",
      content: "Simply enter your departure city, destination, travel date, and number of passengers on the homepage. Click 'Search buses' to view available trips. Select your preferred bus, choose your seats on the interactive seat map, fill in passenger details, and complete payment with MTN MoMo, Orange Money, or card.",
    },
    {
      title: "Can I choose my exact seat on the bus?",
      content: "Yes! Every trip on Goyanki shows a live seat map (2x2 layout for VIP coaches, 2x3 for Standard buses) so you can pick your preferred window or aisle seat before paying. Available seats are shown in green, and you can select multiple seats for group travel.",
    },
    {
      title: "How far in advance can I book?",
      content: "A paid booking is valid for any future trip date — there is no maximum advance window. Check-in (boarding) opens on your trip's travel day. We recommend booking at least 1-2 days ahead for popular routes like Douala-Yaoundé or during holidays and weekends when buses fill up quickly.",
    },
    {
      title: "Do I need to create an account to book?",
      content: "No account is required for a pay-now booking! Simply enter your phone number and name at checkout. To create a seat reservation (hold now, pay later), you must sign in so your hold appears under Account → Reservations with a live countdown.",
    },
  ];

  const paymentFaqs = [
    {
      title: "How do I pay with MTN Mobile Money?",
      content: "At checkout, select 'MTN Mobile Money' and confirm your MTN phone number (+237...). You'll receive a USSD prompt on your phone asking you to approve the payment. Enter your MTN MoMo PIN to complete, and your QR ticket appears instantly on screen.",
    },
    {
      title: "How do I pay with Orange Money?",
      content: "Select 'Orange Money' at checkout and enter your Orange line number. You'll receive a payment notification. Dial #150# or use the Orange Money app to approve the transaction. Your e-ticket is sent immediately after payment confirmation.",
    },
    {
      title: "Are there any hidden fees?",
      content: "No hidden fees! The total shown at checkout is what you pay — seat fares for a full booking, or the reservation fee when you hold seats. There are no surprise charges.",
    },
    {
      title: "What happens if my payment fails or arrives after the deadline?",
      content: "For a pay-now booking, if MoMo/card fails or the 15-minute payment window ends, the booking is cancelled/expired and your seat is released. If money is deducted after expiry, the booking is not revived — contact support so we can issue a refund.",
    },
    {
      title: "Can I use a promo code on a reservation?",
      content: "Promo codes apply to immediate pay-now bookings only, not reservation holds. When you are on a Booking checkout, signed-in passengers can select any promo assigned to their account.",
    },
    {
      title: "Is my payment secure?",
      content: "Absolutely. All payments are encrypted with 256-bit SSL security. We never store your mobile money PIN or card details. MTN MoMo and Orange Money transactions are processed directly through Cameroon's trusted mobile payment infrastructure.",
    },
  ];

  const ticketFaqs = [
    {
      title: "Do I need to print my ticket?",
      content: "No printing required! Your ticket is a QR code sent instantly to your phone via SMS and WhatsApp. Simply show the QR code from your phone at the bus station boarding counter. You can also download it as a PDF or screenshot it for offline access.",
    },
    {
      title: "What if I don't receive my ticket?",
      content: "Your ticket is sent via SMS and WhatsApp immediately after payment. If you don't receive it within 2 minutes, check your spam folder or open Account / Manage booking and enter your booking code to retrieve it. You can also contact our support team on WhatsApp: +237 670 000 111.",
    },
    {
      title: "Can I share my ticket with someone else?",
      content: "No, tickets are non-transferable and linked to the passenger name provided at booking. The name on your ticket must match your ID for boarding. If travel plans change, you'll need to cancel and rebook under the new passenger's name.",
    },
    {
      title: "When can I check in and how do I verify my code?",
      content: "A confirmed ticket is valid until the bus departs, and check-in opens on the trip's travel day. You can verify any booking/reservation reference (BK-XXXXXX) or ticket code (TKT-XXXXXXXX-X) without a phone number on the Verify page to see whether it is confirmed, an active reservation, awaiting payment, unpaid fee, expired, cancelled, or departed.",
    },
    {
      title: "When should I arrive at the boarding station?",
      content: "We recommend arriving at least 30 minutes before the scheduled departure time for smooth boarding. During peak travel periods (Friday evenings, Sundays, holidays), arrive 45-60 minutes early as stations can be busy.",
    },
  ];

  const changesFaqs = [
    {
      title: "Can I change my travel date?",
      content: "Yes! Open Manage booking, enter your booking code and phone number, then click 'Change date'. You can reschedule for free up to 2 hours before departure, subject to seat availability on your new date. If the new ticket costs more, you'll pay the difference; if it costs less, the balance is saved as travel credit.",
    },
    {
      title: "How do I cancel my booking?",
      content: "Go to Manage booking, enter your details, and click 'Cancel booking'. Cancellations made more than 24 hours before departure receive an 80% refund. Cancellations within 24 hours receive a 50% refund. No-shows are not refundable. Refunds are processed back to your original payment method within 3-5 business days.",
    },
    {
      title: "What if the bus operator cancels the trip?",
      content: "In the rare event of operator cancellation, you'll be notified immediately via SMS and WhatsApp. You'll receive a full 100% refund (no deductions) or free rebooking to the next available departure. Refunds are processed automatically within 24 hours.",
    },
    {
      title: "Can I modify passenger details after booking?",
      content: "Minor spelling corrections (e.g., 'Jean' to 'John') can be made up to 6 hours before departure by contacting our support team on WhatsApp. For major changes (completely different passenger name), you'll need to cancel and create a new booking.",
    },
  ];

  const faqSections = [
    {
      title: "Booking & Search",
      icon: MagnifyingGlass,
      items: bookingFaqs,
    },
    {
      title: "Payment & Fees",
      icon: CreditCard,
      items: paymentFaqs,
    },
    {
      title: "Tickets & Boarding",
      icon: Ticket,
      items: ticketFaqs,
    },
    {
      title: "Changes & Cancellations",
      icon: ArrowsClockwise,
      items: changesFaqs,
    },
  ] as const;

  const allFaqs = [
    ...bookingFaqs,
    ...paymentFaqs,
    ...ticketFaqs,
    ...changesFaqs,
  ];

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: allFaqs.map((item) => ({
      "@type": "Question",
      name: item.title,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.content,
      },
    })),
  };

  const breadcrumbLd = breadcrumbJsonLd([
    { name: isFr ? "Accueil" : "Home", url: `${base}/${locale}` },
    { name: t("title"), url: `${base}/${locale}/help` },
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqLd) }}
      />

      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-300">
          <Headset size={22} weight="duotone" aria-hidden="true" />
        </div>
        <h1 className="font-heading text-xl font-medium tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="mx-auto mt-1.5 max-w-xl text-sm text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {/* Quick Contact Banner */}
      <section className="mt-6 rounded-[5px] border border-primary-200 bg-primary-50/70 p-4 sm:p-5 dark:border-primary-900/30 dark:bg-primary-950/40">
        <div className="flex flex-col items-center gap-1 text-center sm:flex-row sm:items-start sm:gap-3 sm:text-left">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-primary-600 shadow-sm dark:bg-card">
            <ChatCircleDots size={18} weight="duotone" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-medium text-foreground sm:text-[15px]">
              {t("contactTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-[13px]">
              {t("contactSubtitle")}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <a
            href="https://wa.me/237670000111"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[5px] bg-[#16A34A] px-4 py-2.5 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-[#15803D]"
          >
            <WhatsappLogo size={18} weight="fill" aria-hidden="true" />
            <span>WhatsApp Support</span>
          </a>
          <a
            href="tel:+237699000222"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[5px] border border-border bg-card px-4 py-2.5 text-[13px] font-medium text-foreground shadow-sm transition-colors hover:border-primary-300"
          >
            <Phone size={18} weight="duotone" className="text-primary-500" aria-hidden="true" />
            <span>+237 699 000 222</span>
          </a>
          <a
            href="mailto:support@goyanki.cm"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[5px] border border-border bg-card px-4 py-2.5 text-[13px] font-medium text-foreground shadow-sm transition-colors hover:border-primary-300"
          >
            <EnvelopeSimple size={18} weight="duotone" className="text-primary-500" aria-hidden="true" />
            <span>support@goyanki.cm</span>
          </a>
        </div>
      </section>

      {/* Booking vs Reservation Comparison */}
      <section className="mt-8" aria-labelledby="booking-vs-reservation-heading">
        <h2
          id="booking-vs-reservation-heading"
          className="font-heading text-base font-medium text-foreground sm:text-lg"
        >
          {t("compareTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("compareSubtitle")}
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-[5px] border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-200">
                <CheckCircle size={14} weight="fill" aria-hidden="true" />
                {t("compareBookingBadge")}
              </span>
            </div>
            <h3 className="mt-3 text-sm font-medium text-foreground sm:text-[15px]">
              {t("compareBookingTitle")}
            </h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300 sm:text-[13px]">
              <li>{t("compareBookingPoint1")}</li>
              <li>{t("compareBookingPoint2")}</li>
              <li>{t("compareBookingPoint3")}</li>
              <li>{t("compareBookingPoint4")}</li>
            </ul>
          </div>

          <div className="rounded-[5px] border border-amber-200 bg-amber-50/40 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-200">
                <ClockCountdown size={14} weight="fill" aria-hidden="true" />
                {t("compareReservationBadge")}
              </span>
            </div>
            <h3 className="mt-3 text-sm font-medium text-foreground sm:text-[15px]">
              {t("compareReservationTitle")}
            </h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300 sm:text-[13px]">
              <li>{t("compareReservationPoint1")}</li>
              <li>{t("compareReservationPoint2")}</li>
              <li>{t("compareReservationPoint3")}</li>
              <li>{t("compareReservationPoint4")}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ Sections */}
      <div className="mt-8 space-y-8">
        {faqSections.map((section) => {
          const Icon = section.icon;
          return (
            <section key={section.title}>
              <h2 className="mb-3 flex items-center gap-2 text-[15px] font-medium text-foreground">
                <span className="flex size-7 items-center justify-center rounded-md bg-muted text-primary-600 dark:text-primary-400">
                  <Icon size={15} weight="duotone" aria-hidden="true" />
                </span>
                {section.title}
              </h2>
              <Accordion items={section.items} />
            </section>
          );
        })}
      </div>

      {/* Bottom CTA */}
      <div className="mt-10 rounded-[5px] border border-border bg-muted/30 p-5 text-center sm:p-6">
        <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-full bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-300">
          <Question size={18} weight="duotone" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-medium text-foreground sm:text-[15px]">
          Still have questions?
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground sm:text-[13px]">
          Our customer support team is available 7 days a week to help you with
          any booking or travel questions.
        </p>
        <a
          href="https://wa.me/237670000111"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 rounded-[5px] bg-primary-500 px-5 py-2.5 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-primary-600"
        >
          <WhatsappLogo size={18} weight="fill" aria-hidden="true" />
          <span>Chat with us on WhatsApp</span>
        </a>
      </div>
    </main>
  );
}
