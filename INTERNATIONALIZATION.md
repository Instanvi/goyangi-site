# Bayline Booking Site - Internationalization Setup

## Overview
This project uses **next-intl** for internationalization with support for English (en) and French (fr) languages.

## Structure

```
bayline-booking-site/
├── app/
│   ├── [locale]/           # Locale-specific routes
│   │   ├── layout.tsx      # Locale layout with i18n provider
│   │   └── page.tsx        # Localized home page
│   ├── layout.tsx          # Root layout
│   └── globals.css
├── components/
│   ├── Header.tsx          # Navigation with language switcher
│   └── LanguageSwitcher.tsx # Language toggle component
├── i18n/
│   ├── routing.ts          # Routing configuration
│   ├── request.ts          # Server-side i18n setup
│   └── navigation.ts       # Navigation helpers
├── messages/
│   ├── en.json             # English translations (complete)
│   └── fr.json             # French translations (placeholder with [FR] prefix)
├── middleware.ts           # Next.js middleware for locale detection
└── next.config.ts          # Next.js config with next-intl plugin
```

## Current Implementation Status

### ✅ Complete
- **next-intl** installed and configured
- Locale routing setup (en, fr)
- Middleware for automatic locale detection
- English translations fully implemented
- French translation structure created with placeholders
- Language switcher component
- Header with localized navigation
- Server and client components configured

### 📝 English Translations
All English strings are complete in `messages/en.json`:
- Navigation
- Hero section
- Services
- Fleet information
- Booking form
- Destinations
- Testimonials
- Contact form
- Footer
- About page

### 🔄 French Translations
French translations in `messages/fr.json` are marked with `[FR]` prefix as placeholders. These need to be translated by a French speaker or translation service.

## Usage

### In Server Components
```tsx
import { useTranslations } from 'next-intl';

export default function Page() {
  const t = useTranslations('hero');
  
  return <h1>{t('title')}</h1>;
}
```

### In Client Components
```tsx
'use client';

import { useTranslations } from 'next-intl';

export default function Component() {
  const t = useTranslations('common');
  
  return <button>{t('bookNow')}</button>;
}
```

### Navigation Between Locales
```tsx
import { Link } from '@/i18n/navigation';

<Link href="/about">About</Link> // Automatically uses current locale
```

### Programmatic Navigation
```tsx
'use client';

import { useRouter } from '@/i18n/navigation';

export default function Component() {
  const router = useRouter();
  
  const navigate = () => {
    router.push('/about'); // Maintains current locale
  };
}
```

## URL Structure
- English (default): `/` or `/en`
- French: `/fr`
- All routes automatically prefixed with locale

Examples:
- `/` → `/en` (redirected)
- `/fr` → French home page
- `/en/about` → English about page
- `/fr/about` → French about page

## Configuration Files

### `i18n/routing.ts`
Defines available locales and default locale:
```typescript
export const routing = defineRouting({
  locales: ['en', 'fr'],
  defaultLocale: 'en',
});
```

### `middleware.ts`
Handles automatic locale detection and URL rewriting

### `next.config.ts`
Integrates next-intl plugin for server-side rendering support

## Adding New Translations

1. Add new keys to `messages/en.json`:
```json
{
  "newSection": {
    "title": "New Title",
    "description": "New Description"
  }
}
```

2. Add corresponding keys to `messages/fr.json`:
```json
{
  "newSection": {
    "title": "[FR] New Title",
    "description": "[FR] New Description"
  }
}
```

3. Use in components:
```tsx
const t = useTranslations('newSection');
<h1>{t('title')}</h1>
```

## Translation Keys Structure

### Common
- `common.home`, `common.about`, `common.services`, `common.contact`
- `common.bookNow`, `common.learnMore`, `common.getStarted`

### Navigation
- `nav.home`, `nav.fleet`, `nav.destinations`, `nav.about`, `nav.contact`, `nav.bookTrip`

### Hero Section
- `hero.title`, `hero.subtitle`, `hero.cta`

### Services
- `services.title`, `services.subtitle`
- `services.ferryService.{title,description}`
- `services.yachtCharter.{title,description}`
- `services.islandHopping.{title,description}`
- `services.corporateEvents.{title,description}`

### Fleet
- `fleet.title`, `fleet.subtitle`, `fleet.viewDetails`
- `fleet.capacity`, `fleet.passengers`, `fleet.speed`, `fleet.knots`, `fleet.amenities`

### Booking
- `booking.title`, `booking.selectRoute`, `booking.selectDate`, `booking.selectTime`
- `booking.passengers`, `booking.adults`, `booking.children`, `booking.infants`
- `booking.contactInfo`, `booking.fullName`, `booking.email`, `booking.phone`
- `booking.specialRequests`, `booking.submit`, `booking.success`

### Destinations
- `destinations.title`, `destinations.subtitle`, `destinations.exploreMore`

### Testimonials
- `testimonials.title`, `testimonials.subtitle`

### Contact
- `contact.title`, `contact.subtitle`, `contact.address`, `contact.phone`, `contact.email`
- `contact.sendMessage`, `contact.yourName`, `contact.yourEmail`, `contact.yourPhone`
- `contact.message`, `contact.messageSent`

### Footer
- `footer.companyName`, `footer.description`, `footer.quickLinks`, `footer.services`
- `footer.legal`, `footer.privacyPolicy`, `footer.termsOfService`
- `footer.followUs`, `footer.copyright`

### About
- `about.title`, `about.subtitle`, `about.story`, `about.mission`, `about.values`, `about.team`

## Development

Run the development server:
```bash
npm run dev
```

Access the site:
- English: http://localhost:3000 or http://localhost:3000/en
- French: http://localhost:3000/fr

## Next Steps for Production

1. **Complete French Translations**: Replace all `[FR]` placeholders with proper French translations
2. **SEO**: Add locale-specific metadata in page components
3. **Testing**: Test all routes in both languages
4. **Dynamic Content**: If you have CMS content, integrate translations
5. **Date/Time Formatting**: Configure locale-specific formatting using next-intl's formatting features

## Resources

- [next-intl Documentation](https://next-intl-docs.vercel.app/)
- [Next.js Internationalization](https://nextjs.org/docs/advanced-features/i18n-routing)
