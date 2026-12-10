# Bayline Ferry Services - Booking Website

A modern, internationalized ferry booking website built with Next.js 16, TypeScript, and Tailwind CSS.

## Features

- 🌐 **Internationalization**: Full support for English and French using next-intl
- 🎨 **Modern UI**: Clean, responsive design with Tailwind CSS
- ⚡ **Fast**: Built with Next.js 16 and Turbopack
- 📱 **Mobile-First**: Fully responsive design
- 🔄 **Dynamic Routing**: Locale-aware navigation
- 🎯 **TypeScript**: Full type safety

## Tech Stack

- **Framework**: Next.js 16.5.1
- **Language**: TypeScript 5.x
- **Styling**: Tailwind CSS 4.3.3
- **Internationalization**: next-intl 3.28.6
- **Fonts**: Geist Sans & Geist Mono

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm, yarn, pnpm, or bun

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The app supports two languages:
- English (default): http://localhost:3000 or http://localhost:3000/en
- French: http://localhost:3000/fr

### Build

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

## Project Structure

```
bayline-booking-site/
├── app/
│   ├── [locale]/           # Locale-specific routes
│   │   ├── layout.tsx      # Locale layout with i18n provider
│   │   └── page.tsx        # Localized home page
│   ├── layout.tsx          # Root layout
│   └── globals.css         # Global styles
├── components/
│   ├── Header.tsx          # Navigation header
│   └── LanguageSwitcher.tsx # Language toggle
├── i18n/
│   ├── routing.ts          # Routing configuration
│   ├── request.ts          # Server-side i18n
│   └── navigation.ts       # Navigation helpers
├── messages/
│   ├── en.json            # English translations
│   └── fr.json            # French translations (needs translation)
├── public/                 # Static assets
├── middleware.ts           # Locale detection middleware
└── next.config.ts          # Next.js configuration
```

## Internationalization

The site uses **next-intl** for internationalization. See [INTERNATIONALIZATION.md](./INTERNATIONALIZATION.md) for detailed documentation.

### Quick Usage

#### Server Components
```tsx
import { useTranslations } from 'next-intl';

export default function Page() {
  const t = useTranslations('hero');
  return <h1>{t('title')}</h1>;
}
```

#### Client Components
```tsx
'use client';
import { useTranslations } from 'next-intl';

export default function Component() {
  const t = useTranslations('common');
  return <button>{t('bookNow')}</button>;
}
```

### Translation Status

- ✅ **English**: All strings complete
- 🔄 **French**: Structure created with `[FR]` placeholders - needs translation

## Available Routes

- `/` - Home page
- `/fleet` - Fleet information (to be created)
- `/destinations` - Destinations (to be created)
- `/about` - About page (to be created)
- `/contact` - Contact page (to be created)
- `/booking` - Booking page (to be created)

All routes automatically work with both locales (en/fr).

## Development Notes

- Uses Next.js 16 with Turbopack for fast development
- Tailwind CSS 4.x configured for styling
- TypeScript for type safety
- Font optimization with next/font
- Automatic locale detection via middleware

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [next-intl Documentation](https://next-intl-docs.vercel.app/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new).

Check out the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## License

Private - All rights reserved

