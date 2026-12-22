# Booking vs Reservation (`goyangi-site`)

A **booking** and a **reservation** are two distinct scenarios across the site and match Core's `booking.kind` field (`"booking"` | `"reservation"`).

| | Booking (`kind: "booking"`) | Reservation (`kind: "reservation"`) |
| --- | --- | --- |
| Meaning | Pay full fare now | Hold seats now, pay fare later |
| When offered | Origin station is `active`; if its terminal is `offline`, only for departures on a later day (Africa/Douala) | Departure is 24h or more away and the operator allows online reservations |
| Card action | **Book now** · *Pay the full fare* | **Reserve** · *Pay a deposit, fare later* |
| Charged at checkout | Seat fares (+ platform booking fee if enabled) | Reservation fee only (flat operator fee if `> 0`, otherwise default **20%** deposit) |
| Promo codes | Available when signed in | Hidden and not sent (never redeemed early on a hold) |
| Pending state | **Awaiting payment** with live countdown to `paymentWindowExpiresAt` (15 min) | **Reserved** (fee paid, hold active) or **Fee unpaid** (awaiting reservation fee) |
| Failure / expiry | Booking cancelled/expired, seat released | Hold not activated / expired, seat released |
| Confirm action | Never shown on `kind: "booking"` | Shown on active reservations in Account → Reservations and Manage (supports MTN MoMo / Orange Money) |
| `kind` after paying | Stays `"booking"` (`status: "confirmed"`) | Stays `"reservation"` (`status: "confirmed"`) |

## Where each scenario is surfaced

- **Trip & Connection Cards** (`features/trips/components/trip-card.tsx`, `connection-card.tsx`):
  - Every card shows one button per available action (`sale-actions.tsx`), or a **Counter only** notice with the reason. Rules live in `features/trips/lib/origin-bookability.ts` and mirror Core.
  - The chosen action is stored as `checkoutMode` and carried to checkout. A reservation is never switched to a full charge without the passenger choosing it.
  - Connection cards need every leg to allow the action; reserving is only offered when a leg's origin is not live.
- **Checkout** (`features/bookings/components/checkout-view.tsx`):
  - Sends `mode: "book"` or `mode: "reserve"`.
  - Hides promo codes in reserve mode and omits `promoCode` from the request payload.
  - Supports flat or default 20% reservation deposits, disables reservations within 24 hours of departure (`departure_under_24h`), and shows distinct payment failure copy for booking vs reservation.
  - Stores `kind` and `expiresAt` in the optimistic `AccountBookingItem` cache entry.
- **Connection Checkout** (`features/itineraries/components/connection-checkout-view.tsx`):
  - In reserve mode, omits `payment`, `promoCode`, and hardcoded `holdMinutes`, letting Core create the hold using the operator's hold window.
  - In book mode, sends full payment so Core stores each leg as `kind: "booking"`.
- **Ticket / Status Page** (`features/bookings/components/ticket-view.tsx`):
  - Determines scenario from `booking.kind` (falling back to `(reservationFeeMinor ?? 0) > 0` only for legacy payloads).
  - Shows an explicit **Booking** / **Reservation** badge in the header strip.
  - Renders three distinct pending views: **Awaiting payment** (with countdown to `paymentWindowExpiresAt`), **Reservation fee pending**, and **Seats held**.
  - Colors individual ticket status badges by the parent booking state (emerald when `confirmed`, amber when `pending`, red otherwise).
- **Manage & Verify** (`features/manage/components/manage-view.tsx`):
  - Verify tabs clarify that `BK-XXXXXX` verifies any booking/reservation reference and `TKT-XXXXXXXX-X` verifies an individual ticket slug/QR.
  - Verify results show the `bookingKind` badge, handle all Core reasons (`not_found`, `fee_unpaid`, `awaiting_payment`, `expired`, `cancelled`, `refunded`, `trip_departed`, `not_boardable`), and display `paymentWindowExpiresAt` for awaiting-payment bookings.
  - Lookup cards show the **Booking** / **Reservation** badge, distinct pending status labels (**Awaiting payment**, **Reserved**, **Fee unpaid**, **Expired**), preserve `payment` state when opening `/ticket`, and allow choosing **MTN MoMo** or **Orange Money** when confirming a reservation.
- **Account** (`features/account/components/account-bookings-tab.tsx`, `account-reservations-tab.tsx`):
  - Bookings tab displays an explicit **Booking** / **Reservation** badge, **Awaiting payment** label with countdown for pending bookings, and routes confirmed rows to Tickets vs pending rows to Manage.
  - Reservations tab displays the **Reservation** badge and formats remaining time as `Xh Ym` when ≥ 1 hour (`MM:SS` under 1 hour).
- **Help Page** (`app/[locale]/help/page.tsx`):
  - Includes a bilingual **Booking vs Reservation** comparison card (EN/FR via `messages/*.json`) plus dedicated FAQs covering both flows, promo codes, failed/late payments, verification codes, and travel-day check-in.

## Related docs

- Backend contract: `core/docs/BOOKING_VS_RESERVATION.md`
- Reservation API: `core/docs/MOBILE_RESERVATION_API.md`
- Online booking API: `core/docs/ONLINE_BOOKING_API.md`
