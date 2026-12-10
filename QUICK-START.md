# Quick Start Guide - Bayline Booking Site

## Installation & Setup (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Open in Browser
- English: http://localhost:3000 or http://localhost:3000/en
- French: http://localhost:3000/fr

## What You Have Now

✅ **Fully Working**:
- English translations (100% complete)
- French structure (ready for translation)
- Language switcher in header
- Locale-based routing
- Responsive navigation
- TypeScript type safety

🔄 **Needs Work**:
- French translations (currently have `[FR]` placeholders)
- Additional pages (fleet, destinations, about, contact, booking)

## Quick Translation Guide

### To Translate French Strings

1. Open `messages/fr.json`
2. Find strings with `[FR]` prefix:
   ```json
   "title": "[FR] Experience Luxury Water Transportation"
   ```
3. Replace with French translation:
   ```json
   "title": "Découvrez le transport maritime de luxe"
   ```
4. Save file - changes appear immediately in dev mode

### Translation Priority Order

1. **Navigation** (`nav` section) - Most visible
2. **Hero** (`hero` section) - First thing users see
3. **Common** (`common` section) - Used throughout
4. **Services** (`services` section) - Core content
5. **Footer** (`footer` section) - On every page
6. Rest can be done as pages are created

## Adding a New Page

### Example: Creating the About Page

1. Create `app/[locale]/about/page.tsx`:
```tsx
import { useTranslations } from 'next-intl';

export default function AboutPage() {
  const t = useTranslations('about');
  
  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <h1 className="text-4xl font-bold mb-4">{t('title')}</h1>
      <p className="text-lg text-gray-600">{t('subtitle')}</p>
      {/* Add more content */}
    </div>
  );
}
```

2. The page automatically works for both languages:
   - `/en/about` - English
   - `/fr/about` - French

## Using Translations in Components

### Server Component (Default)
```tsx
import { useTranslations } from 'next-intl';

export default function MyComponent() {
  const t = useTranslations('services');
  
  return (
    <div>
      <h2>{t('title')}</h2>
      <p>{t('subtitle')}</p>
    </div>
  );
}
```

### Client Component (Interactive)
```tsx
'use client';
import { useTranslations } from 'next-intl';

export default function MyButton() {
  const t = useTranslations('common');
  
  return <button onClick={() => alert('Clicked!')}>
    {t('bookNow')}
  </button>;
}
```

## Project Structure Quick Reference

```
bayline-booking-site/
├── app/[locale]/          ← Add new pages here
│   ├── layout.tsx         ← Main layout with header
│   └── page.tsx           ← Home page
├── components/            ← Reusable components
│   ├── Header.tsx
│   └── LanguageSwitcher.tsx
├── messages/              ← Translation files
│   ├── en.json           ← ✅ Complete
│   └── fr.json           ← 🔄 Needs translation
└── i18n/                  ← i18n configuration (don't touch)
```

## Common Tasks

### Add a New Translation Key

1. Add to `messages/en.json`:
```json
{
  "pricing": {
    "title": "Our Pricing",
    "currency": "USD"
  }
}
```

2. Add to `messages/fr.json`:
```json
{
  "pricing": {
    "title": "[FR] Our Pricing",
    "currency": "USD"
  }
}
```

3. Use in component:
```tsx
const t = useTranslations('pricing');
<h2>{t('title')}</h2>
```

### Create a Link

```tsx
import { Link } from '@/i18n/navigation';

<Link href="/about">About Us</Link>
// Automatically uses current locale
```

### Get Current Language

```tsx
'use client';
import { useLocale } from 'next-intl';

export default function Component() {
  const locale = useLocale(); // 'en' or 'fr'
  
  return <div>Current language: {locale}</div>;
}
```

## Testing Your Changes

1. Save your files
2. Check browser (should hot reload)
3. Test both languages:
   - Switch using language toggle in header
   - Or manually visit `/en` and `/fr` URLs

## Build for Production

```bash
# Build
npm run build

# Start production server
npm start
```

## Need Help?

- **Full Documentation**: See `INTERNATIONALIZATION.md`
- **Implementation Details**: See `IMPLEMENTATION-SUMMARY.md`
- **next-intl Docs**: https://next-intl-docs.vercel.app/

## Quick Troubleshooting

**Problem**: "Module not found" error
**Solution**: Run `npm install` again

**Problem**: Translations don't appear
**Solution**: Check you're using the correct key path in `useTranslations()`

**Problem**: Language switch doesn't work
**Solution**: Make sure you're using `Link` from `@/i18n/navigation`, not `next/link`

**Problem**: French shows English text
**Solution**: Check that your French translation file has the same key structure as English

---

**You're all set!** Start by translating `messages/fr.json` and creating your first page. 🚀
