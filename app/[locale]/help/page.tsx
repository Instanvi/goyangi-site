import { getTranslations } from "next-intl/server";
import { WhatsappLogo, Phone, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import { Accordion } from "@/components/ui/faq-accordion";

export default async function HelpPage() {
  const t = await getTranslations("help");

  const bookingFaqs = [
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
      content: "You can book bus tickets up to 60 days in advance. We recommend booking at least 1-2 days ahead for popular routes like Douala-Yaoundé or during holidays and weekends when buses fill up quickly.",
    },
    {
      title: "Do I need to create an account to book?",
      content: "No account is required! Simply enter your phone number and name at checkout. We'll send your booking confirmation and QR ticket via SMS and WhatsApp. You can manage your booking anytime using your booking code and phone number.",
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
      content: "No hidden fees! The price you see on the search results page is exactly what you'll pay, including the ticket fare and a small booking fee (typically 100-200 XAF). There are no surprise charges at checkout.",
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
      content: "Your ticket is sent via SMS and WhatsApp immediately after payment. If you don't receive it within 2 minutes, check your spam folder or visit the 'My trips' page and enter your booking code to retrieve it. You can also contact our support team on WhatsApp: +237 670 000 111.",
    },
    {
      title: "Can I share my ticket with someone else?",
      content: "No, tickets are non-transferable and linked to the passenger name provided at booking. The name on your ticket must match your ID for boarding. If travel plans change, you'll need to cancel and rebook under the new passenger's name.",
    },
    {
      title: "When should I arrive at the boarding station?",
      content: "We recommend arriving at least 30 minutes before the scheduled departure time for smooth boarding. During peak travel periods (Friday evenings, Sundays, holidays), arrive 45-60 minutes early as stations can be busy.",
    },
  ];

  const changesFaqs = [
    {
      title: "Can I change my travel date?",
      content: "Yes! Visit the 'My trips' page, enter your booking code and phone number, then click 'Change date'. You can reschedule for free up to 2 hours before departure, subject to seat availability on your new date. If the new ticket costs more, you'll pay the difference; if it costs less, the balance is saved as travel credit.",
    },
    {
      title: "How do I cancel my booking?",
      content: "Go to 'My trips', enter your details, and click 'Cancel booking'. Cancellations made more than 24 hours before departure receive an 80% refund. Cancellations within 24 hours receive a 50% refund. No-shows are not refundable. Refunds are processed back to your original payment method within 3-5 business days.",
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

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-base text-muted-foreground sm:text-lg">
          {t("subtitle")}
        </p>
      </div>

      {/* Quick Contact Banner */}
      <section className="mt-8 rounded-2xl border border-primary-200 bg-primary-50/70 p-6 dark:border-primary-900/30 dark:bg-primary-950/40">
        <div className="text-center">
          <h2 className="font-heading text-xl font-bold text-foreground">
            {t("contactTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("contactSubtitle")}</p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a
              href="https://wa.me/237670000111"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#15803D] hover:shadow-md"
            >
              <WhatsappLogo size={20} weight="fill" />
              <span>WhatsApp Support</span>
            </a>
            <a
              href="tel:+237699000222"
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground shadow-sm transition-all hover:border-primary-300 hover:shadow-md"
            >
              <Phone size={20} weight="duotone" className="text-primary-500" />
              <span>+237 699 000 222</span>
            </a>
            <a
              href="mailto:support@goyanki.cm"
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground shadow-sm transition-all hover:border-primary-300 hover:shadow-md"
            >
              <EnvelopeSimple size={20} weight="duotone" className="text-primary-500" />
              <span>support@goyanki.cm</span>
            </a>
          </div>
        </div>
      </section>

      {/* FAQ Sections */}
      <div className="mt-12 space-y-12">
        <section>
          <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">
            Booking & Search
          </h2>
          <Accordion items={bookingFaqs} />
        </section>

        <section>
          <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">
            Payment & Fees
          </h2>
          <Accordion items={paymentFaqs} />
        </section>

        <section>
          <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">
            Tickets & Boarding
          </h2>
          <Accordion items={ticketFaqs} />
        </section>

        <section>
          <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">
            Changes & Cancellations
          </h2>
          <Accordion items={changesFaqs} />
        </section>
      </div>

      {/* Bottom CTA */}
      <div className="mt-12 rounded-2xl border border-border bg-muted/30 p-8 text-center">
        <h3 className="font-heading text-xl font-bold text-foreground">
          Still have questions?
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Our customer support team is available 7 days a week to help you with any booking or travel questions.
        </p>
        <a
          href="https://wa.me/237670000111"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-500 px-6 py-3 font-semibold text-white shadow-sm transition-all hover:bg-primary-600 hover:shadow-md"
        >
          <WhatsappLogo size={20} weight="fill" />
          <span>Chat with us on WhatsApp</span>
        </a>
      </div>
    </main>
  );
}
