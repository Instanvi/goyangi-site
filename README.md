# Goyanki passenger site (`goyangi-site`)

Public booking web for Goyanki Bus. Next.js App Router, next-intl (EN/FR), Tailwind, shadcn UI, axios + TanStack Query.

## Architecture

```text
app/[locale]/…          # Thin routes
components/ui/          # shadcn primitives
features/
  trips/                # search, connections, trip cards
  seats/                # seat map + /live hook
  bookings/             # direct POST /online/bookings
  itineraries/          # connecting journeys IT-
  organizations/        # public operator catalog
  pricing/              # seat quotes
  auth/ manage/ …       # account / manage flows
lib/client-api.ts       # shared axios (authApi, coreApi)
```

Each feature exposes `api/*.service.ts` (axios), `hooks/use-*.ts` (TanStack Query), and `components/`.

## Booking flows (MD coverage)

**Direct** — [`ONLINE_BOOKING_API.md`](../core/docs/ONLINE_BOOKING_API.md)

1. Operators — `GET /online/organizations`
2. Search — segment search + trip connections
3. Seats — `GET /online/trips/:id/seats` (occupied / reserved / leased)
4. Checkout — pay now (**seat fares**; optional platform booking fee if enabled) **or** hold (**reservation fee only**)
5. Manage — lookup + cancel by `BK-` reference

### Fees (passenger UI)

- No generic “service fee” copy.
- **Book:** `amountDueToBookMinor` (fares; booking fee line only if `bookingFeeMinor > 0`).
- **Reserve:** `amountDueToReserveMinor` (org reservation fee only). Never show reservation fee on the book path.
- Summary **Total** must match the Pay CTA. Details: [`ONLINE_BOOKING_API.md`](../core/docs/ONLINE_BOOKING_API.md) § Pricing & fees.

**Connecting** — [`client-app-interconnection-api.md`](../core/docs/client-app-interconnection-api.md)

1. Search shows `connections[]`
2. Dual-leg seat stepper — `/booking/connection/seats`
3. `POST /online/itineraries` (`book` | `reserve`)
4. Manage — lookup `IT-` itineraries, cancel, QR per leg when confirmed

**Live seats** — `useTripSeatsLive` polls REST and joins Socket.IO `/live` when the core namespace is available.

## Scripts

```bash
npm install
npm run dev
npm run build
```

## Environment

Copy `.env.example` → `.env.local`:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_CORE_URL` | Core API origin (no trailing slash); also Socket.IO `/live` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth client id (optional) |
| `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` | Site origin returned to after Google sign-in |

## Design

Tokens and brand rules live in `DESIGN-SYSTEM.md` and `app/globals.css` (Goyanki red). Interactive controls use shadcn under `components/ui`.
