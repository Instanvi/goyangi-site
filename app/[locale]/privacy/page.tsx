import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale === "fr";

  return buildPageMetadata({
    locale,
    path: "/privacy",
    title: isFr ? "Politique de confidentialité" : "Privacy Policy",
    description: isFr
      ? "Comment Goyanki collecte, utilise et protège vos données personnelles lors de la réservation de bus au Cameroun."
      : "How Goyanki collects, uses, and protects your personal information when you book buses in Cameroon.",
  });
}

export default async function PrivacyPage() {
  const t = await getTranslations("privacy");

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-medium text-foreground sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 10, 2026
        </p>
      </div>

      <div className="prose prose-neutral max-w-none dark:prose-invert">
        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            1. Introduction
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Welcome to Goyanki Cameroon ("<strong>Goyanki</strong>", "<strong>we</strong>", "<strong>us</strong>", or "<strong>our</strong>"). We operate the goyanki.cm website and mobile applications (collectively, the "<strong>Platform</strong>"). This Privacy Policy explains how we collect, use, disclose, and safeguard your personal information when you use our bus booking services across Cameroon.
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            By using Goyanki, you agree to the collection and use of information in accordance with this policy. If you do not agree with our policies and practices, please do not use our Platform.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            2. Information We Collect
          </h2>
          
          <h3 className="mb-2 mt-4 font-heading text-lg font-medium text-foreground">
            2.1 Information You Provide
          </h3>
          <ul className="ml-6 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Booking Information:</strong> Full name, phone number (+237), email address, and optional national ID or passport number for passenger verification.</li>
            <li><strong>Payment Information:</strong> MTN Mobile Money or Orange Money phone numbers. Card payment details are processed securely by our PCI-compliant payment partners; we do not store full card numbers.</li>
            <li><strong>Communications:</strong> When you contact our support team via WhatsApp, phone, or email, we may retain records of your inquiries and our responses.</li>
          </ul>

          <h3 className="mb-2 mt-4 font-heading text-lg font-medium text-foreground">
            2.2 Information Collected Automatically
          </h3>
          <ul className="ml-6 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Device & Usage Data:</strong> IP address, browser type, operating system, device identifiers, pages viewed, time spent on pages, referring URLs, and interaction data.</li>
            <li><strong>Location Data:</strong> With your permission (mobile apps only), we may collect approximate location data to suggest nearby boarding stations and display relevant routes.</li>
            <li><strong>Cookies & Similar Technologies:</strong> We use cookies, web beacons, and similar tracking technologies to enhance your experience, remember preferences, and analyze Platform usage.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            3. How We Use Your Information
          </h2>
          <ul className="ml-6 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Service Delivery:</strong> Process bookings, generate QR e-tickets, send SMS/WhatsApp confirmations, and facilitate boarding with bus operators.</li>
            <li><strong>Payment Processing:</strong> Complete transactions via MTN MoMo, Orange Money, or card payment gateways.</li>
            <li><strong>Customer Support:</strong> Respond to inquiries, resolve booking issues, and provide assistance via WhatsApp, phone, or email.</li>
            <li><strong>Trip Reminders:</strong> Send departure alerts, boarding reminders, and travel updates via SMS and push notifications (if enabled).</li>
            <li><strong>Platform Improvement:</strong> Analyze usage patterns, optimize search and booking flows, and develop new features.</li>
            <li><strong>Marketing (with consent):</strong> Send promotional offers, route announcements, and travel tips via email or SMS. You can opt out anytime.</li>
            <li><strong>Legal Compliance:</strong> Comply with Cameroon laws, respond to legal requests, prevent fraud, and enforce our Terms of Service.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            4. How We Share Your Information
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            We may share your personal information with:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Bus Operators:</strong> We share passenger names, phone numbers, and seat assignments with the bus companies operating your booked trips to facilitate boarding and ensure safety compliance.</li>
            <li><strong>Payment Providers:</strong> MTN Cameroon, Orange Cameroon, and card payment processors receive only the information necessary to complete your transactions securely.</li>
            <li><strong>Service Providers:</strong> Third-party vendors who assist with SMS delivery, email communications, cloud hosting (AWS/Google Cloud), analytics (Google Analytics), and customer support tools.</li>
            <li><strong>Legal Authorities:</strong> When required by law, court order, or government regulation, or to protect our rights, property, or the safety of our users.</li>
            <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets, your information may be transferred to the acquiring entity.</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            <strong>We do not sell your personal data to third parties for marketing purposes.</strong>
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            5. Data Security
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            We implement industry-standard security measures to protect your personal information:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Encryption:</strong> All data transmitted between your device and our servers is encrypted using SSL/TLS (256-bit) technology.</li>
            <li><strong>Secure Storage:</strong> Personal data is stored on secure servers with restricted access, regular backups, and monitoring for unauthorized activity.</li>
            <li><strong>Access Controls:</strong> Only authorized Goyanki employees and contractors with legitimate business needs can access personal information.</li>
            <li><strong>Payment Security:</strong> Mobile money and card payments are processed through PCI DSS-compliant gateways. We never store your Mobile Money PIN or full card numbers.</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            While we strive to protect your data, no method of transmission over the internet or electronic storage is 100% secure. We cannot guarantee absolute security.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            6. Your Data Rights
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Under Cameroon data protection laws, you have the following rights:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Access:</strong> Request a copy of the personal information we hold about you.</li>
            <li><strong>Correction:</strong> Update or correct inaccurate or incomplete information via your booking management page or by contacting support.</li>
            <li><strong>Deletion:</strong> Request deletion of your personal data, subject to legal retention requirements (e.g., financial records for tax compliance).</li>
            <li><strong>Objection:</strong> Object to processing of your data for marketing purposes (opt-out links are provided in all promotional messages).</li>
            <li><strong>Data Portability:</strong> Receive your data in a structured, machine-readable format (e.g., CSV export of booking history).</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            To exercise these rights, contact us at <a href="mailto:privacy@goyanki.cm" className="text-primary-500 underline">privacy@goyanki.cm</a> or WhatsApp +237 670 000 111. We will respond within 30 days.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            7. Data Retention
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            We retain your personal information for as long as necessary to provide services and comply with legal obligations:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Booking & Payment Records:</strong> Retained for 7 years to comply with Cameroon tax and accounting laws.</li>
            <li><strong>Marketing Data:</strong> Retained until you opt out or close your account, whichever comes first.</li>
            <li><strong>Support Logs:</strong> Retained for 2 years for quality assurance and dispute resolution.</li>
            <li><strong>Anonymous Analytics:</strong> Aggregated, anonymized usage data may be retained indefinitely for Platform improvement.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            8. Cookies & Tracking Technologies
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            We use cookies and similar technologies to enhance your experience:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li><strong>Essential Cookies:</strong> Required for core functionality like maintaining your session, remembering search preferences, and securing your account.</li>
            <li><strong>Analytics Cookies:</strong> Help us understand how users interact with the Platform (e.g., Google Analytics) to improve usability.</li>
            <li><strong>Marketing Cookies:</strong> Track campaign performance and display personalized ads (requires your consent).</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            You can manage cookie preferences through your browser settings. Note that disabling essential cookies may affect Platform functionality.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            9. Children's Privacy
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Goyanki is not intended for users under 18 years old. We do not knowingly collect personal information from minors. If a parent or guardian becomes aware that their child has provided us with personal information without consent, please contact us immediately at <a href="mailto:privacy@goyanki.cm" className="text-primary-500 underline">privacy@goyanki.cm</a>.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            10. Third-Party Links
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Our Platform may contain links to third-party websites or services (e.g., bus operator websites, payment gateways). We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            11. Changes to This Privacy Policy
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            We may update this Privacy Policy from time to time to reflect changes in our practices, legal requirements, or Platform features. We will notify you of material changes via:
          </p>
          <ul className="ml-6 mt-3 list-disc space-y-2 text-base text-muted-foreground">
            <li>A prominent notice on the Platform homepage</li>
            <li>Email or SMS to registered users (if applicable)</li>
            <li>Push notification (mobile app users)</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Your continued use of Goyanki after the updated policy takes effect constitutes acceptance of the changes.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-medium text-foreground">
            12. Contact Us
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
          </p>
          <div className="mt-4 rounded-xl border border-border bg-muted/30 p-6">
            <p className="text-base font-medium text-foreground">Goyanki Cameroon</p>
            <p className="mt-2 text-sm text-muted-foreground">Email: <a href="mailto:privacy@goyanki.cm" className="text-primary-500 underline">privacy@goyanki.cm</a></p>
            <p className="text-sm text-muted-foreground">WhatsApp: <a href="https://wa.me/237670000111" className="text-primary-500 underline">+237 670 000 111</a></p>
            <p className="text-sm text-muted-foreground">Phone: +237 699 000 222</p>
            <p className="mt-2 text-sm text-muted-foreground">Address: Bonanjo, Douala, Cameroon</p>
          </div>
        </section>

        <div className="mt-8 rounded-xl border border-primary-200 bg-primary-50/50 p-6 dark:border-primary-900/30 dark:bg-primary-950/30">
          <p className="text-sm text-muted-foreground">
            By using Goyanki, you acknowledge that you have read and understood this Privacy Policy and agree to our data practices as described herein.
          </p>
        </div>
      </div>
    </main>
  );
}
