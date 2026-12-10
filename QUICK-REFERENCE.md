# Quick Reference Card - Bayline Design System

## 🎯 Key Concept
**Everything is centralized in `app/globals.css`** - Change colors, spacing, typography from ONE file!

## 🎨 Main Brand Color
```css
--primary-500: #3563FF  /* Bayline Blue */
```

## 📦 Import Components
```tsx
import { Button, Card, Input, Badge, Alert } from '@/components/ui';
```

## 🔧 Common Patterns

### Button Usage
```tsx
<Button>Book Now</Button>
<Button variant="outline">Learn More</Button>
<Button variant="success" size="lg">Confirm</Button>
<Button loading>Processing...</Button>
```

### Form with Validation
```tsx
<Label htmlFor="email" required>Email</Label>
<Input 
  id="email"
  type="email"
  error={!!errors.email}
  helperText={errors.email?.message}
/>
```

### Card Layout
```tsx
<Card>
  <CardHeader>
    <CardTitle>Toronto to Vancouver</CardTitle>
    <CardDescription>Express Route</CardDescription>
  </CardHeader>
  <CardContent>
    <p className="text-2xl font-bold">$89 CAD</p>
  </CardContent>
</Card>
```

### Status Badges
```tsx
<Badge variant="success">Confirmed</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="destructive">Cancelled</Badge>
```

### Alerts
```tsx
<Alert variant="success">
  <AlertTitle>Success!</AlertTitle>
  <AlertDescription>Booking confirmed</AlertDescription>
</Alert>
```

## 🎨 Tailwind Classes (Using Design Tokens)

### Colors
```tsx
className="bg-primary-600 text-white"
className="text-primary-500"
className="border-primary-200"
```

### Typography
```tsx
className="text-xs"   // Fluid small text
className="text-base" // Fluid body text
className="text-2xl"  // Fluid heading
className="font-bold leading-tight"
```

### Spacing
```tsx
className="p-6"       // Padding
className="mt-4 mb-8" // Margins
className="space-y-6" // Vertical spacing between children
className="gap-4"     // Gap in flex/grid
```

### Layout
```tsx
className="container"           // Centered container with padding
className="section"             // Section with vertical padding
className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
className="flex items-center justify-between"
```

## 🛠 Utility Functions

```tsx
import { 
  cn,                    // Merge classes
  formatCurrency,        // $89.00 CAD
  formatDate,           // January 15, 2026
  formatTime,           // 2:30 PM
  formatDuration,       // 2 hrs 15 min
  isValidEmail,         // Validation
  isValidPhone,         // Validation
  formatPhone,          // (123) 456-7890
} from '@/lib/utils';
```

## 📱 Responsive Breakpoints
```tsx
className="hidden md:block"           // Hide on mobile, show on tablet+
className="grid grid-cols-1 lg:grid-cols-3"
className="text-sm md:text-base lg:text-lg"
```

**Breakpoints:**
- Base: 360px (mobile)
- sm: 640px
- md: 768px
- lg: 1024px
- xl: 1280px

## 🌙 Dark Mode
Automatically handled via system preference. All colors have dark variants.

## 🎯 Mobile-First
- All components are mobile-first
- Touch targets minimum 44x44px on mobile
- Fluid typography scales smoothly

## 🚀 Quick Start Checklist

- [ ] Import components from `@/components/ui`
- [ ] Use Tailwind classes with design tokens
- [ ] Add `cn()` utility for conditional classes
- [ ] Test on mobile first (360px)
- [ ] Check dark mode
- [ ] Verify accessibility (keyboard nav, focus states)

## 📄 Full Documentation
See `DESIGN-SYSTEM.md` for complete details

## 🧪 Component Showcase
Visit `/showcase` to see all components in action
