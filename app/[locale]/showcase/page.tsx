"use client";

import { useTranslations } from 'next-intl';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Badge,
  Alert,
  AlertTitle,
  AlertDescription,
  Skeleton,
  Spinner,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui';

export default function ShowcasePage() {
  const t = useTranslations('common');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <section className="bg-primary-600 text-white py-12">
        <div className="container">
          <h1 className="text-4xl md:text-5xl font-medium mb-4">
            Goyanki Design System Showcase
          </h1>
          <p className="text-xl text-primary-100">
            All components styled with our centralized design tokens
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="container py-12 space-y-16">
        {/* Buttons Section */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Buttons</h2>
            <p className="text-muted-foreground">
              Various button variants and sizes for different use cases
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>All available button styles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-4">
                <Button>Default</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link</Button>
                <Button variant="success">Success</Button>
              </div>
              
              <div className="flex flex-wrap gap-4">
                <Button size="sm">Small</Button>
                <Button size="default">Default</Button>
                <Button size="lg">Large</Button>
                <Button size="xl">Extra Large</Button>
              </div>
              
              <div className="flex flex-wrap gap-4">
                <Button loading>Loading</Button>
                <Button disabled>Disabled</Button>
                <Button fullWidth>Full Width Button</Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Form Components */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Form Components</h2>
            <p className="text-muted-foreground">
              Inputs, selects, and form controls
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Form Elements</CardTitle>
              <CardDescription>Input fields and controls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" required>Full Name</Label>
                <Input 
                  id="name" 
                  placeholder="Enter your name"
                  helperText="This field is required"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email"
                  placeholder="you@example.com"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email-error">Email (with error)</Label>
                <Input 
                  id="email-error" 
                  type="email"
                  placeholder="you@example.com"
                  error
                  helperText="Please enter a valid email address"
                />
              </div>
              
              <div className="space-y-2">
                <Label>City</Label>
                <Select defaultValue="douala">
                  <SelectTrigger>
                    <SelectValue placeholder="Select a city" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="douala">Douala</SelectItem>
                    <SelectItem value="yaounde">Yaoundé</SelectItem>
                    <SelectItem value="bafoussam">Bafoussam</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox id="showcase-flex" />
                <Label htmlFor="showcase-flex">Flexible dates</Label>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline">
                    Open menu
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem>Account</DropdownMenuItem>
                  <DropdownMenuItem>My trips</DropdownMenuItem>
                  <DropdownMenuItem>Sign out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea 
                  id="message"
                  placeholder="Tell us about your travel plans..."
                  helperText="Maximum 500 characters"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Badges */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Badges</h2>
            <p className="text-muted-foreground">
              Status indicators and labels
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Badge Variants</CardTitle>
              <CardDescription>Different badge styles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="destructive">Destructive</Badge>
                <Badge variant="success">Success</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="info">Info</Badge>
                <Badge variant="outline">Outline</Badge>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Alerts */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Alerts</h2>
            <p className="text-muted-foreground">
              Notification and message boxes
            </p>
          </div>
          
          <div className="space-y-4">
            <Alert>
              <AlertTitle>Default Alert</AlertTitle>
              <AlertDescription>
                This is a default alert with normal information.
              </AlertDescription>
            </Alert>
            
            <Alert variant="success">
              <AlertTitle>Success!</AlertTitle>
              <AlertDescription>
                Your booking has been confirmed successfully.
              </AlertDescription>
            </Alert>
            
            <Alert variant="warning">
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                Please review your booking details before proceeding.
              </AlertDescription>
            </Alert>
            
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                There was an error processing your request. Please try again.
              </AlertDescription>
            </Alert>
            
            <Alert variant="info">
              <AlertTitle>Information</AlertTitle>
              <AlertDescription>
                Bus schedules may vary during holidays and special events.
              </AlertDescription>
            </Alert>
          </div>
        </section>

        {/* Loading States */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Loading States</h2>
            <p className="text-muted-foreground">
              Skeletons and spinners
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Loading Indicators</CardTitle>
              <CardDescription>Visual feedback for loading content</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="font-medium mb-3">Spinners</h4>
                <div className="flex items-center gap-6">
                  <Spinner size="sm" />
                  <Spinner size="md" />
                  <Spinner size="lg" />
                  <Spinner size="xl" />
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-3">Skeleton Loaders</h4>
                <div className="space-y-3">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-3/4" />
                  <Skeleton className="h-12 w-1/2" />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Cards */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Cards</h2>
            <p className="text-muted-foreground">
              Content containers and information boxes
            </p>
          </div>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Toronto to Vancouver</CardTitle>
                <CardDescription>Express Route</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-medium text-primary-600">$89 CAD</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Departure: 8:00 AM
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Montreal to Quebec City</CardTitle>
                <CardDescription>Standard Route</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-medium text-primary-600">$45 CAD</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Departure: 10:30 AM
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Ottawa to Toronto</CardTitle>
                <CardDescription>Premium Route</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-medium text-primary-600">$65 CAD</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Departure: 2:00 PM
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Typography</h2>
            <p className="text-muted-foreground">
              Fluid, responsive text styles
            </p>
          </div>
          
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h1>Heading 1 - Plus Jakarta Sans</h1>
              <h2>Heading 2 - Plus Jakarta Sans</h2>
              <h3>Heading 3 - Plus Jakarta Sans</h3>
              <h4>Heading 4 - Plus Jakarta Sans</h4>
              <h5>Heading 5 - Plus Jakarta Sans</h5>
              <h6>Heading 6 - Plus Jakarta Sans</h6>
              
              <p className="text-lg">
                Large paragraph text - Instrument Sans with fluid sizing that
                adapts from mobile (360px) to desktop seamlessly.
              </p>
              
              <p>
                Default paragraph text - Our design system uses CSS custom
                properties with clamp() for truly responsive typography that
                scales smoothly across all viewport sizes.
              </p>
              
              <p className="text-sm text-muted-foreground">
                Small text in muted color for less important information.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Colors */}
        <section className="space-y-6">
          <div>
            <h2 className="text-3xl font-medium mb-2">Color Palette</h2>
            <p className="text-muted-foreground">
              Brand color #A00C0C and semantic colors
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Primary Colors</CardTitle>
              <CardDescription>Brand blue scale (50-950)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 md:grid-cols-11 gap-2">
                {['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map((shade) => (
                  <div key={shade} className="space-y-1">
                    <div
                      className={`h-16 rounded-lg bg-primary-${shade} border border-border`}
                      style={{ backgroundColor: `var(--primary-${shade})` }}
                    />
                    <p className="text-xs text-center">{shade}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
