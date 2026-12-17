# Goyanki site UI specification

Web booking UX contract for `goyangi-site`. Adapted from Apple Human Interface Guidelines via the apple-design skill—principles kept, native chrome not copied.

## 1. Purpose per surface

| Surface | One job |
| --- | --- |
| Home | Search trips; secondary verify band |
| Search / results | Choose a trip |
| Checkout | Pay / reserve seats |
| Verify | Confirm a code is valid |
| Manage | Look up or verify a booking without signing in |
| Account | Signed-in hub for reservations, bookings, tickets, payments, promos |

Every screen should answer: *what is this for?* Extra chrome that does not serve that job should go.

## 2. Navigation

- The signed-in hub is labeled **Account** (FR: **Compte**), never “My trips.”
- Account (5 sections): use a **sidebar** on `md+` and a full-width vertical section list below `md`.
- Manage / verify (2 modes, 2 verify kinds): keep the original **horizontal pill tabs** (`rounded-full` segmented control)—do not replace with a vertical list or sidebar.
- Sidebar items: icon + short label + optional count; min **44px** hit height; clear selected state (`aria-current` or `aria-selected`).
- Prefer familiar icons (Phosphor) at one weight system-wide.

## 3. Hero pages

- Home and Account (signed-in) may use a full-bleed brand hero (`primary-950` + gradient overlay; optional photo).
- On hero routes, the site header starts **transparent** over the hero (light-on-dark contrast). After the user scrolls past the hero (sentinel / IntersectionObserver), the header becomes solid `bg-background/95` with border and default foreground.
- Profile (“me”) lives **inside** the account hero—no bordered white card around the identity block.
- Signed-out `/account` stays a centered auth card (no empty hero).

## 4. Lists

- Prefer a single bordered list with row dividers over stacked heavy cards.
- Row pattern: **primary title**, one **secondary meta** line, **status** (chip / countdown), trailing **amount + one primary action**.
- Keep text succinct; use `tabular-nums` for times, codes, and money.
- Empty states: short title, one hint, one CTA.

## 5. Modality

- Dialogs large enough for forms: auth/profile ≈ `max-w-lg`; compact progress ≈ `max-w-md`.
- Always offer a visible dismiss control (X and/or Cancel). Escape and overlay click remain.
- Do not allow dismiss while a payment is actively in flight (failed state may dismiss).

## 6. Forms

- Labels quieter than controls: base `Label` is `text-xs font-medium`.
- Landing search labels already use `text-xs`—leave them alone.
- Controls meet ~44–48px min height on primary actions and key fields.
- Errors sit inline under the field.

## 7. Feedback

- Loading: skeletons that match final layout shape.
- Hold expiry: live countdown with `tabular-nums`; expired state is obvious without layout jump.
- Toasts for success/error of discrete actions (save profile, sign out).

## 8. Typography, color, craft

- Use site tokens: `font-heading`, `primary-*`, `muted-foreground`, `border`, `card`, `background`.
- Avoid generic “AI app” looks (purple glow, cream+terracotta clichés, emoji decoration).
- Spacing: consistent section rhythm (`pt`/`pb` scales already used on home).
- Motion: short transitions on header solidify and sticky chrome only—no decorative noise.

## Derived from (apple-design / HIG)

- `design-principles.md` — Purpose, Agency, Familiarity, Simplicity, Craft, Delight
- `sidebars.md` — leading rail for top-level areas; compact alternative when space is tight
- `lists-and-tables.md` — succinct row text; clear selection/status feedback
- `tab-bars.md` — top-level destinations (site bottom bar on mobile)
- `modality.md` / sheets — focused temporary tasks with clear dismiss
- `entering-data.md` / `text-fields.md` — label and field clarity
- `feedback.md` / `loading.md` / `writing.md` — empty states and progress
- `layout.md` / `typography.md` / `color.md` / `accessibility.md` — foundations
- `references/cross-platform.md` — map sidebar/list/sheet vocabulary to Next.js + React
