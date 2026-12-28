# Goyanki Booking Site - Design System Documentation

## Overview

This design system is built with **centralized customization** in mind. All design tokens (colors, spacing, typography, etc.) are defined in `app/globals.css` using CSS custom properties, allowing you to change the entire look and feel from a single file.

## 🎨 Brand Identity

- **Primary Color**: `#A00C0C` (Goyanki Red)
- **Approach**: Mobile-first responsive design
- **Base Screen**: 360px (mobile)
- **Target**: 90+ Lighthouse mobile scores

## 📐 Design Tokens (Centralized in globals.css)

### Colors

All colors are defined as CSS variables and can be changed in `:root` and `@media (prefers-color-scheme: dark)` sections:

#### Primary (Brand Red #A00C0C)
```css
--primary-50 through --primary-950
```
Main brand color scale with 11 shades for various use cases.

#### Neutral/Gray
```css
--neutral-50 through --neutral-950
```
Used for text, backgrounds, and UI elements.

#### Semantic Colors
```css
--success-50, --success-500, --success-600, --success-700
--warning-50, --warning-500, --warning-600, --warning-700
--error-50, --error-500, --error-600, --error-700
--info-50, --info-500, --info-600, --info-700
```

#### System Colors
```css
--background, --foreground
--muted, --muted-foreground
--card, --card-foreground
--popover, --popover-foreground
--border, --border-strong, --input-border
--ring (focus states)
```

### Typography

#### Font Families
- **Heading**: Faculty Glyphic
- **Body**: Lato

Loaded via Next.js `next/font/google` (`Faculty_Glyphic` weight 400, `Lato` weights 400 and 700, `display: swap`). Dates still use Inter.

#### Fluid Typography Scale
All text sizes use `clamp()` for responsive scaling:

```css
--text-xs: clamp(0.75rem, 0.7rem + 0.25vw, 0.875rem)
--text-sm: clamp(0.875rem, 0.8rem + 0.35vw, 1rem)
--text-base: clamp(1rem, 0.95rem + 0.25vw, 1.125rem)
--text-lg: clamp(1.125rem, 1.05rem + 0.35vw, 1.25rem)
--text-xl: clamp(1.25rem, 1.15rem + 0.5vw, 1.5rem)
--text-2xl: clamp(1.5rem, 1.35rem + 0.75vw, 1.875rem)
--text-3xl: clamp(1.875rem, 1.65rem + 1.125vw, 2.25rem)
--text-4xl: clamp(2.25rem, 1.95rem + 1.5vw, 3rem)
--text-5xl: clamp(3rem, 2.5rem + 2.5vw, 3.75rem)
```

#### Line Heights
```css
--leading-tight: 1.25
--leading-snug: 1.375
--leading-normal: 1.5
--leading-relaxed: 1.625
--leading-loose: 2
```

#### Font Weights
```css
--font-light: 300
--font-normal: 400
--font-medium: 500
--font-semibold: 600
--font-bold: 700
--font-extrabold: 800
```

### Spacing Scale

```css
--space-xs: 0.25rem    /* 4px */
--space-sm: 0.5rem     /* 8px */
--space-md: 1rem       /* 16px */
--space-lg: 1.5rem     /* 24px */
--space-xl: 2rem       /* 32px */
--space-2xl: 3rem      /* 48px */
--space-3xl: 4rem      /* 64px */
--space-4xl: 6rem      /* 96px */
```

#### Component-Specific Spacing
```css
--space-section: clamp(3rem, 2rem + 5vw, 6rem)
--space-container: clamp(1rem, 2vw, 1.5rem)
--space-card: clamp(1rem, 1.5vw, 1.5rem)
```

### Border Radius

```css
--radius-sm: 0.25rem   /* 4px */
--radius-md: 0.5rem    /* 8px */
--radius-lg: 0.75rem   /* 12px */
--radius-xl: 1rem      /* 16px */
--radius-2xl: 1.5rem   /* 24px */
--radius-full: 9999px
```

#### Component Radius
```css
--radius-button: var(--radius-lg)
--radius-card: var(--radius-xl)
--radius-input: var(--radius-md)
--radius-dialog: var(--radius-2xl)
```

### Shadows

```css
--shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05)
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)
--shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)
--shadow-2xl: 0 25px 50px -12px rgb(0 0 0 / 0.25)
--shadow-inner: inset 0 2px 4px 0 rgb(0 0 0 / 0.05)
```

### Transitions & Animations

```css
--transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-slow: 350ms cubic-bezier(0.4, 0, 0.2, 1)

--ease-in: cubic-bezier(0.4, 0, 1, 1)
--ease-out: cubic-bezier(0, 0, 0.2, 1)
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1)
```

### Z-Index Scale

```css
--z-dropdown: 1000
--z-sticky: 1020
--z-fixed: 1030
--z-modal-backdrop: 1040
--z-modal: 1050
--z-popover: 1060
--z-tooltip: 1070
```

## 🧩 Components

All components are located in `components/ui/` and can be imported from `@/components/ui`:

### Button
```tsx
import { Button } from '@/components/ui';

<Button>Default</Button>
<Button variant="outline">Outline</Button>
<Button variant="success">Success</Button>
<Button size="lg">Large</Button>
<Button loading>Loading...</Button>
<Button fullWidth>Full Width</Button>
```

**Variants**: default, destructive, outline, secondary, ghost, link, success  
**Sizes**: sm, default, lg, xl, icon

### Card
```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui';

<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>Content here</CardContent>
  <CardFooter>Footer content</CardFooter>
</Card>
```

### Input
```tsx
import { Input, Label } from '@/components/ui';

<Label htmlFor="email" required>Email</Label>
<Input 
  id="email" 
  type="email"
  placeholder="you@example.com"
  error={hasError}
  helperText="Enter a valid email"
/>
```

### Select
```tsx
import { Select, Label } from '@/components/ui';

<Label htmlFor="city">City</Label>
<Select id="city">
  <option value="">Select a city</option>
  <option value="toronto">Toronto</option>
</Select>
```

### Textarea
```tsx
import { Textarea, Label } from '@/components/ui';

<Label htmlFor="message">Message</Label>
<Textarea 
  id="message"
  placeholder="Enter your message..."
  helperText="Maximum 500 characters"
/>
```

### Badge
```tsx
import { Badge } from '@/components/ui';

<Badge>Default</Badge>
<Badge variant="success">Success</Badge>
<Badge variant="warning">Warning</Badge>
<Badge variant="destructive">Error</Badge>
```

### Alert
```tsx
import { Alert, AlertTitle, AlertDescription } from '@/components/ui';

<Alert variant="success">
  <AlertTitle>Success!</AlertTitle>
  <AlertDescription>Your booking is confirmed</AlertDescription>
</Alert>
```

**Variants**: default, success, warning, destructive, info

### Skeleton
```tsx
import { Skeleton } from '@/components/ui';

<Skeleton className="h-12 w-full" />
<Skeleton className="h-8 w-3/4" />
```

### Spinner
```tsx
import { Spinner } from '@/components/ui';

<Spinner size="md" />
<Spinner size="lg" variant="light" />
```

**Sizes**: sm, md, lg, xl  
**Variants**: default, light, muted

## 🎯 Mobile-First Approach

### Breakpoints
```css
/* Base: 360px (mobile) - no media query needed */
/* sm: 640px */
/* md: 768px */
/* lg: 1024px */
/* xl: 1280px */
/* 2xl: 1536px */
```

### Touch-Friendly Sizing
On mobile (< 640px), all interactive elements have a minimum size of 44x44px for better touch targets.

## 🌙 Dark Mode

Dark mode is automatically enabled based on user's system preferences. All colors have dark mode variants defined in `globals.css`.

To test:
1. Open DevTools
2. Toggle "Prefers Color Scheme: dark" in Rendering settings

## 🛠 Utility Functions

Located in `lib/utils.ts`:

### cn() - Class Name Utility
```tsx
import { cn } from '@/lib/utils';

<div className={cn("base-class", isActive && "active-class")} />
```

### Formatting
```tsx
import { formatCurrency, formatDate, formatTime, formatDuration } from '@/lib/utils';

formatCurrency(89, 'en-CA') // "$89.00"
formatDate(new Date(), 'en') // "January 15, 2026"
formatTime(new Date(), 'en') // "2:30 PM"
formatDuration(135, 'en') // "2 hrs 15 min"
```

### Validation
```tsx
import { isValidEmail, isValidPhone } from '@/lib/utils';

isValidEmail('user@example.com') // true
isValidPhone('(123) 456-7890') // true
```

## 🎨 Customization Guide

### Changing the Primary Color

1. Open `app/globals.css`
2. Find the `:root` section
3. Update the `--primary-*` variables with your brand color scale
4. The entire site updates automatically!

Example - Changing to green:
```css
:root {
  --primary-500: #10b981; /* Your new brand color */
  --primary-600: #059669;
  /* ... update other shades */
}
```

### Changing Typography

Update font imports in `app/[locale]/layout.tsx`:
```tsx
import { Faculty_Glyphic, Lato } from "next/font/google";

const lato = Lato({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
});

const facultyGlyphic = Faculty_Glyphic({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-faculty-glyphic",
  display: "swap",
});
```

### Adjusting Spacing

Modify spacing scale in `app/globals.css`:
```css
:root {
  --space-md: 1.25rem; /* Change from 1rem to 1.25rem */
  --space-section: clamp(4rem, 3rem + 5vw, 8rem); /* Larger sections */
}
```

## 📱 Performance

- **Fonts**: Loaded via Next.js with `display: swap`
- **CSS**: All tokens in one file, no runtime JavaScript
- **Components**: Tree-shakeable, import only what you need
- **Images**: Use Next.js `<Image>` component with optimization
- **Icons**: Consider using Phosphor Icons (lightweight, tree-shakeable)

## 🧪 Testing Components

Visit `/showcase` to see all components in action with various states and configurations.

## 📚 Resources

- [Tailwind CSS v4 Docs](https://tailwindcss.com)
- [Next.js 15 Docs](https://nextjs.org/docs)
- [next-intl Docs](https://next-intl-docs.vercel.app)
- [Faculty Glyphic](https://fonts.google.com/specimen/Faculty+Glyphic)
- [Lato](https://fonts.google.com/specimen/Lato)

## ✅ Phase 1 Complete

**What's Included:**
- ✅ Centralized design tokens in globals.css
- ✅ Complete color system (primary, neutral, semantic)
- ✅ Fluid typography with clamp()
- ✅ Spacing, radius, shadow scales
- ✅ 10+ UI components (Button, Card, Input, etc.)
- ✅ Dark mode support
- ✅ Mobile-first responsive design
- ✅ Accessibility features (focus states, touch targets)
- ✅ Utility functions for common tasks
- ✅ Component showcase page

**Everything is customizable from globals.css! 🎉**
