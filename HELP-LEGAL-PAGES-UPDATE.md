# Help & Legal Pages Update

## Summary
Enhanced the bayline-booking-site with improved Help page using accordions and added comprehensive Privacy Policy and Terms & Conditions pages.

## Changes Made

### 1. New Accordion Component
**File:** `components/ui/Accordion.tsx`
- Created reusable accordion component with smooth animations
- Features expand/collapse functionality with chevron icons
- Supports both string and React node content
- Styled with Proxima Nova font and Goyangi design system

### 2. Enhanced Help Page
**File:** `app/[locale]/help/page.tsx`
- Completely redesigned with professional accordion-based FAQ sections
- Organized into 4 main categories:
  - **Booking & Search** (4 FAQs)
  - **Payment & Fees** (4 FAQs)
  - **Tickets & Boarding** (4 FAQs)
  - **Changes & Cancellations** (4 FAQs)
- Added prominent contact banner at the top
- WhatsApp, phone, and email contact buttons with proper styling
- Bottom CTA section encouraging users to reach support
- Much more comprehensive content covering real user scenarios

### 3. Privacy Policy Page
**File:** `app/[locale]/privacy/page.tsx`
- Complete GDPR/African data protection compliant privacy policy
- 12 comprehensive sections covering:
  1. Introduction
  2. Information We Collect (user-provided & automatic)
  3. How We Use Your Information
  4. How We Share Your Information
  5. Data Security (encryption, storage, access controls)
  6. Your Data Rights (access, correction, deletion, etc.)
  7. Data Retention policies
  8. Cookies & Tracking Technologies
  9. Children's Privacy
  10. Third-Party Links
  11. Changes to Privacy Policy
  12. Contact Information
- Professional layout with clear sections and bullet points
- Styled with proper typography using Proxima Nova
- Contact information in highlighted card format

### 4. Terms and Conditions Page
**File:** `app/[locale]/terms/page.tsx`
- Comprehensive legal terms covering all aspects of the service
- 12 detailed sections:
  1. Agreement to Terms
  2. Eligibility requirements
  3. Platform Services description
  4. Booking Process (fares, reservations, payment)
  5. Changes & Cancellations (with refund table)
  6. Travel & Boarding (check-in, luggage, conduct)
  7. Liability & Disclaimers
  8. User Conduct & Prohibited Activities
  9. Intellectual Property
  10. Dispute Resolution (mediation, arbitration)
  11. Modifications to Terms
  12. Contact Information
- Detailed refund policy table
- Clear operator vs platform responsibilities
- Cameroon-specific legal framework
- Professional formatting with proper sections

### 5. Footer Updates
**File:** `components/layout/Footer.tsx`
- Added links to Privacy Policy and Terms & Conditions
- Reorganized Support section to include legal links
- Maintained clean 4-column layout
- All links properly routed with locale support

## Key Features

### Visual Design
- ✅ Uses Proxima Nova font family (from djama-auto)
- ✅ Consistent with Goyangi design system colors
- ✅ Proper dark mode support
- ✅ Responsive layouts for mobile/tablet/desktop
- ✅ Smooth animations on accordions
- ✅ Professional spacing and typography

### Content Quality
- ✅ Comprehensive FAQ coverage (16 questions)
- ✅ Real-world scenarios addressed
- ✅ Clear, user-friendly language
- ✅ Cameroon-specific details (MoMo, Orange Money, XAF currency)
- ✅ Detailed refund and cancellation policies
- ✅ Legal compliance for Cameroon operations

### User Experience
- ✅ Easy-to-scan accordion sections
- ✅ Quick access to contact support
- ✅ Clear navigation from footer
- ✅ Proper linking between pages
- ✅ Professional presentation builds trust

## Testing Checklist

- [ ] Help page loads correctly on /[locale]/help
- [ ] Privacy page loads correctly on /[locale]/privacy
- [ ] Terms page loads correctly on /[locale]/terms
- [ ] Accordions expand/collapse smoothly
- [ ] All contact links work (WhatsApp, email, phone)
- [ ] Footer links navigate correctly
- [ ] Dark mode works on all pages
- [ ] Mobile responsive design looks good
- [ ] Proxima Nova font renders properly
- [ ] All text is readable and properly formatted

## Routes Added

1. `/[locale]/help` - Enhanced help center with accordions
2. `/[locale]/privacy` - Privacy policy page
3. `/[locale]/terms` - Terms and conditions page

## Component Structure

```
bayline-booking-site/
├── app/
│   └── [locale]/
│       ├── help/
│       │   └── page.tsx (✨ Updated with accordions)
│       ├── privacy/
│       │   └── page.tsx (🆕 New)
│       └── terms/
│           └── page.tsx (🆕 New)
├── components/
│   ├── layout/
│   │   └── Footer.tsx (✨ Updated with legal links)
│   └── ui/
│       └── Accordion.tsx (🆕 New reusable component)
└── app/
    └── globals.css (✅ Already has Proxima Nova)
```

## Notes

- All pages use server components for optimal performance
- Translations hook ready (uses `next-intl/server`)
- Proper semantic HTML for accessibility
- SEO-friendly structure with proper headings
- Legal content is comprehensive but should be reviewed by legal team before production
- Contact information (phone numbers, emails) should be updated with real Goyangi details

## Future Enhancements

- [ ] Add structured data (JSON-LD) for SEO
- [ ] Implement cookie consent banner
- [ ] Add breadcrumb navigation
- [ ] Include print-friendly CSS
- [ ] Add "last updated" automatic timestamps
- [ ] Translate legal pages to French
- [ ] Add FAQ schema markup for Google
