import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { localeAlternates } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale === "fr";

  return {
    title: isFr ? "Conditions générales" : "Terms and Conditions",
    description: isFr
      ? "Conditions d'utilisation de la plateforme Goyanki pour la réservation de bus interurbains au Cameroun."
      : "Terms governing your use of the Goyanki platform for intercity bus booking in Cameroon.",
    alternates: localeAlternates("/terms", locale),
  };
}

export default async function TermsPage() {
  const t = await getTranslations("terms");

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
          Terms and Conditions
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 10, 2026
        </p>
      </div>

      <div className="prose prose-neutral max-w-none dark:prose-invert">
        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            1. Agreement to Terms
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Welcome to Goyanki Cameroon ("<strong>Goyanki</strong>", "<strong>we</strong>", "<strong>us</strong>", or "<strong>our</strong>"). These Terms and Conditions ("<strong>Terms</strong>") govern your use of the goyanki.cm website and mobile applications (collectively, the "<strong>Platform</strong>") and the bus booking services we provide across Cameroon.
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            By accessing or using the Platform, you agree to be bound by these Terms and our <Link href="/privacy" className="text-primary-500 underline">Privacy Policy</Link>. If you disagree with any part of these Terms, you must not use our Platform or services.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            2. Eligibility
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            You must be at least 18 years old to use Goyanki and make bookings. By using the Platform, you represent and warrant that:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li>You are 18 years of age or older</li>
            <li>You have the legal capacity to enter into a binding contract under Cameroon law</li>
            <li>All information you provide is accurate, current, and complete</li>
            <li>You will update your information promptly if it changes</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            3. Platform Services
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Goyanki operates as a booking platform connecting passengers with licensed intercity bus operators in Cameroon. Our services include:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li>Search and comparison of bus routes, schedules, and fares</li>
            <li>Real-time seat selection on interactive seat maps</li>
            <li>Secure payment processing via MTN Mobile Money, Orange Money, and card payments</li>
            <li>Digital QR e-ticket generation and delivery via SMS/WhatsApp</li>
            <li>Booking management (rescheduling, cancellations, and refunds)</li>
            <li>Customer support via WhatsApp, phone, and email</li>
          </ul>
          <p className="mt-3 text-base font-semibold text-foreground">
            Important: Goyanki is a technology platform and booking agent only. We do not own or operate buses. The actual travel service is provided by independent bus operators licensed by Cameroon transport authorities.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            4. Booking Process
          </h2>
          
          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            4.1 Fare Display
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            All fares displayed on the Platform are in Central African CFA Francs (XAF) and include:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Base ticket fare set by the bus operator</li>
            <li>Optional platform booking fee when enabled (shown at checkout)</li>
            <li>Reservation fee when holding seats (operator-configured)</li>
            <li>Applicable taxes (if any)</li>
          </ul>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            <strong>The total price shown at checkout is the final amount you will pay. There are no hidden fees.</strong>
          </p>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            4.2 Seat Reservation
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            When you select seats on our interactive seat map, those seats are temporarily reserved for 10 minutes. If payment is not completed within this time, the reservation expires and seats are released for other passengers.
          </p>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            4.3 Payment Confirmation
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            Your booking is confirmed only after successful payment. You will receive:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>QR e-ticket sent via SMS and WhatsApp</li>
            <li>Booking confirmation email (if provided)</li>
            <li>Unique booking code for trip management</li>
          </ul>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            4.4 Passenger Information
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            You must provide accurate passenger details (full name, phone number). The name on your ticket must match a government-issued ID (national ID card, passport, or driver's license) for boarding verification by bus operators.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            5. Changes & Cancellations
          </h2>
          
          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            5.1 Date Changes (Rescheduling)
          </h3>
          <ul className="ml-6 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Free changes:</strong> Allowed up to 2 hours before scheduled departure, subject to seat availability on the new date</li>
            <li><strong>Fare difference:</strong> If the new ticket is more expensive, you pay the difference. If cheaper, the balance is saved as travel credit for future bookings</li>
            <li><strong>Last-minute changes:</strong> Changes within 2 hours of departure are not permitted</li>
          </ul>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            5.2 Cancellations & Refunds
          </h3>
          <table className="mt-3 w-full border-collapse border border-border text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="border border-border p-3 text-left font-semibold">Cancellation Timing</th>
                <th className="border border-border p-3 text-left font-semibold">Refund Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-border p-3">More than 24 hours before departure</td>
                <td className="border border-border p-3">80% refund</td>
              </tr>
              <tr>
                <td className="border border-border p-3">6-24 hours before departure</td>
                <td className="border border-border p-3">50% refund</td>
              </tr>
              <tr>
                <td className="border border-border p-3">Less than 6 hours before departure</td>
                <td className="border border-border p-3">No refund</td>
              </tr>
              <tr>
                <td className="border border-border p-3">No-show (missed departure)</td>
                <td className="border border-border p-3">No refund</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Refunds are processed back to your original payment method within 3-5 business days. Mobile Money refunds may appear instantly depending on your telecom provider.
          </p>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            5.3 Operator Cancellations
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            If a bus operator cancels your trip due to mechanical issues, insufficient bookings, or force majeure, you will receive:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Full 100% refund</strong> (no deductions), or</li>
            <li><strong>Free rebooking</strong> to the next available departure on the same route</li>
          </ul>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Goyanki is not liable for operator cancellations, delays, or changes to schedules beyond our control.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            6. Travel & Boarding
          </h2>
          
          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            6.1 Check-In & Boarding
          </h3>
          <ul className="ml-6 list-disc space-y-2 text-base text-muted-foreground">
            <li>Arrive at the boarding station at least 30 minutes before departure (60 minutes during peak travel periods)</li>
            <li>Present your QR e-ticket (on your phone or printed) and a valid government-issued ID at the operator's check-in counter</li>
            <li>Board only from designated boarding points listed on your ticket</li>
            <li>Boarding closes 5-10 minutes before scheduled departure</li>
          </ul>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            6.2 Luggage Allowance
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            Standard luggage allowance (varies by operator):
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>VIP Buses:</strong> 1 checked bag (up to 20kg) + 1 carry-on (up to 10kg)</li>
            <li><strong>Standard Buses:</strong> 1 checked bag (up to 25kg) + 1 carry-on (up to 7kg)</li>
            <li><strong>Excess baggage:</strong> May incur additional fees charged by the operator at the boarding station</li>
          </ul>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Prohibited items include flammable materials, weapons, illegal substances, and perishable goods. Contact the bus operator directly for specific luggage restrictions.
          </p>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            6.3 Travel Conduct
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            Passengers must:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Follow the bus operator's safety instructions and onboard rules</li>
            <li>Respect fellow passengers, drivers, and staff</li>
            <li>Not consume alcohol or smoke onboard</li>
            <li>Not engage in disruptive or illegal behavior</li>
          </ul>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Bus operators reserve the right to refuse boarding or remove passengers who violate these rules. No refunds will be issued in such cases.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            7. Liability & Disclaimers
          </h2>
          
          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            7.1 Service Limitations
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            Goyanki provides the Platform and booking technology "as is" without warranties of any kind. We do not guarantee:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Uninterrupted or error-free Platform operation</li>
            <li>Accuracy of operator schedules, seat availability, or fare information (we rely on data provided by bus operators)</li>
            <li>Quality, safety, or condition of buses operated by third parties</li>
          </ul>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            7.2 Bus Operator Responsibility
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            The bus operator (not Goyanki) is solely responsible for:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Safe transportation of passengers and luggage</li>
            <li>Vehicle maintenance, driver conduct, and compliance with Cameroon transport regulations</li>
            <li>Delays, accidents, lost/damaged luggage, and onboard service quality</li>
            <li>Resolving disputes related to the actual travel experience</li>
          </ul>

          <h3 className="mb-2 mt-4 font-heading text-lg font-semibold text-foreground">
            7.3 Limitation of Liability
          </h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            To the maximum extent permitted by Cameroon law, Goyanki's liability is limited to the amount you paid for your booking. We are not liable for:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Indirect, incidental, or consequential damages (e.g., missed connections, lost business opportunities)</li>
            <li>Personal injury, illness, or death caused by bus operator negligence</li>
            <li>Loss or damage to personal belongings during travel</li>
            <li>Delays, cancellations, or schedule changes by operators</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            8. User Conduct & Prohibited Activities
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            You agree not to:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Use the Platform for fraudulent bookings, payment chargebacks, or money laundering</li>
            <li>Resell tickets at inflated prices (ticket scalping/touting)</li>
            <li>Share, duplicate, or transfer QR tickets to unauthorized individuals</li>
            <li>Reverse-engineer, scrape, or extract data from the Platform without permission</li>
            <li>Post false reviews, spam, or malicious content</li>
            <li>Impersonate others or misrepresent your identity</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Violations may result in account suspension, booking cancellation without refund, and legal action.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            9. Intellectual Property
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            All content on the Platform (logos, text, images, software, design) is owned by Goyanki or its licensors and protected by Cameroon and international copyright, trademark, and intellectual property laws. You may not:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Reproduce, distribute, or modify Platform content without written permission</li>
            <li>Use Goyanki's name, logo, or branding for commercial purposes</li>
            <li>Create derivative works or competing services based on our technology</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            10. Dispute Resolution
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            In the event of a dispute:
          </p>
          <ol className="ml-6 mt-2 list-decimal space-y-2 text-base text-muted-foreground">
            <li><strong>Contact Support First:</strong> Reach out to our customer service team via WhatsApp (+237 670 000 111) or email (support@goyanki.cm). We aim to resolve issues amicably within 7 business days.</li>
            <li><strong>Mediation:</strong> If unresolved, disputes may be referred to a neutral mediator mutually agreed upon by both parties.</li>
            <li><strong>Arbitration:</strong> Any disputes not resolved through mediation shall be settled by binding arbitration under the rules of the Cameroon Arbitration Center (CAC) in Douala or Yaoundé.</li>
            <li><strong>Governing Law:</strong> These Terms are governed by the laws of Cameroon. The courts of Douala/Yaoundé have exclusive jurisdiction over legal proceedings.</li>
          </ol>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            11. Modifications to Terms
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            We may update these Terms at any time. Material changes will be communicated via:
          </p>
          <ul className="ml-6 mt-2 list-disc space-y-2 text-base text-muted-foreground">
            <li>Prominent notice on the Platform homepage</li>
            <li>Email or SMS to users with active bookings</li>
            <li>Push notification (mobile app users)</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Your continued use of Goyanki after changes take effect constitutes acceptance. If you disagree with the updated Terms, you must stop using the Platform.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold text-foreground">
            12. Contact Information
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            For questions about these Terms or our services:
          </p>
          <div className="mt-4 rounded-xl border border-border bg-muted/30 p-6">
            <p className="text-base font-semibold text-foreground">Goyanki Cameroon</p>
            <p className="mt-2 text-sm text-muted-foreground">Email: <a href="mailto:legal@goyanki.cm" className="text-primary-500 underline">legal@goyanki.cm</a></p>
            <p className="text-sm text-muted-foreground">Support: <a href="mailto:support@goyanki.cm" className="text-primary-500 underline">support@goyanki.cm</a></p>
            <p className="text-sm text-muted-foreground">WhatsApp: <a href="https://wa.me/237670000111" className="text-primary-500 underline">+237 670 000 111</a></p>
            <p className="text-sm text-muted-foreground">Phone: +237 699 000 222</p>
            <p className="mt-2 text-sm text-muted-foreground">Registered Office: Bonanjo, Douala, Cameroon</p>
          </div>
        </section>

        <div className="mt-8 rounded-xl border border-primary-200 bg-primary-50/50 p-6 dark:border-primary-900/30 dark:bg-primary-950/30">
          <p className="text-sm font-semibold text-foreground">
            By using Goyanki, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Last Updated: December 10, 2026 | Effective Date: December 10, 2026
          </p>
        </div>
      </div>
    </main>
  );
}
