# Guardrails — deferred hardening backlog

Functional guardrails intentionally deferred during the Phase 0–5 build. None of these are
bugs in existing flows — they are missing protections to add before real-world / production use.
Captured 2026-06-02.

## High priority (hit by normal real bookings)

- [ ] **Double-booking prevention** — nothing *stops* an admin from assigning the same driver or
  vehicle to two bookings whose `start_datetime` + `duration` overlap. NOTE: the Calendar timeline
  now makes such conflicts *visible* (overlapping bookings stack into lanes in the same vehicle
  row), but there is still no enforcement. Add an overlap check in
  `POST /api/admin/bookings/:id/confirm` and `PATCH /api/admin/bookings/:id`. Consider a DB-level
  exclusion constraint using `tstzrange` on `(assigned_vehicle_id, [start, start+duration))` and the
  same for driver.

- [x] **Driver notification on offer (DONE)** — assigning a driver (confirm or PATCH) now creates an
  in-app driver notification + emails the driver. See `lib/notify.ts` `notifyDriverOffered`.

- [x] **Decline alert to admin (DONE)** — driver decline now creates an in-app admin notification +
  email (`notifyAdminBookingChanged(..., 'declined')`).

- [x] **In-app + email notifications (DONE, 2026-06-03)** — `notifications` table (audience
  admin/driver), bell UI in console + driver app, polled badge. Events wired: new request (admin),
  guest modify (admin), guest cancel (admin + guest email), driver decline (admin), trip offered
  (driver). Email recipient for admin = `ADMIN_NOTIFY_EMAIL` env (in-app always created). STILL
  TODO: real-time push (currently 60s poll); per-admin targeting (all admins share one feed); notify
  the dropped driver when a guest modify/cancel un-assigns them (their stale "trip offered"
  notification lingers, though the trip correctly disappears from their list).

- [ ] **Rate limiting** — public `POST /api/public/bookings` (and the whole API) is unthrottled.
  Add per-IP rate limiting (staylabel used ~1000 req/min). Use `express-rate-limit`.

## Medium priority (data integrity)

- [ ] **Server-side limit enforcement** — `pax <= service.max_pax` and
  `duration >= service.min_duration` are enforced only in the guest UI, not in
  `BookingRequestSchema` / the backend. Validate against the referenced service on insert.

- [ ] **Storage cleanup on delete** — deleting a vehicle / service / driver leaves its uploaded
  images orphaned in the `raito-media` bucket. Delete the storage objects in the CRUD delete path
  (or a periodic sweep).

- [ ] **Booking-ref collision retry** — `booking_ref` uses 8 random hex chars with a unique
  constraint but no retry on the (rare) collision. Insert-retry or widen the token.

## Lower priority (operations / UX)

- [ ] **Admin management UI** — new admins can currently only be created via `npm run seed:admin`.
  Add an "invite admin" action (mirrors the driver-invite flow).

- [x] **Guest self-service (DONE)** — guests can now modify their booking (any time except
  in-progress/done; modifying a confirmed booking re-pends it to `requested`) and cancel it (while
  still `requested`), plus a `/manage` ref+email lookup to return to a booking. STILL TODO:
  admin is now notified (in-app + email) on guest modify/cancel, and the guest gets a cancellation
  email. STILL TODO: a guest *modification* confirmation email, and a "completed" email.

- [ ] **`/manage` lookup is email-only (weak auth) — AGREED to add magic link in the future**
  (decision 2026-06-02). By product choice the lookup currently returns all of an email's bookings
  (with their access tokens) given just the email — so anyone who knows a guest's email can
  view/modify/cancel their bookings. Planned upgrade: a **magic link / email verification** — enter
  email → backend emails the booking link(s) via Resend (proves inbox ownership) instead of
  returning tokens directly. Same "just the email" UX, but secure. Also add rate limiting to the
  lookup endpoint to prevent email enumeration.

- [ ] **Lifecycle emails** — only "request received" and "confirmed" emails exist. Add
  completed / cancelled emails to the guest.

- [ ] **Prod CORS + secrets** — when deploying (Phase 6), add the production guest/console origins
  to `CORS_ORIGINS` and set all secrets in Fly.

## Guest-facing UX

- [x] **Driver & vehicle visible to guest (DONE)** — the booking status page now shows the assigned
  driver (name, photo, languages) and vehicle (label, plate, colour) once assigned. Driver phone is
  intentionally withheld — guest↔driver contact is the future communication feature below.
- [x] **Timezone = JST (DONE)** — guest booking + edit forms treat all times as Japan time
  (fixed UTC+09:00, no DST), labelled "Japan time / JST", and the status page renders in JST.
- [x] **No past pickups (DONE)** — forms set a `min` of now-in-JST, and the backend rejects
  `start_datetime` in the past on both create and guest-edit.
- [ ] **Guest contact / communication channel — AGREED future feature** (decision 2026-06-02).
  Several flows tell the guest to "contact us" (e.g. to cancel a confirmed booking) but no phone/
  email/chat is shown anywhere. Planned as a proper in-app **communication feature** (guest↔driver/
  admin messaging), which will also carry driver contact. Until then there is no support channel on
  the guest site.
- [ ] **Guest trust content** — driver profiles/photos pre-booking, "what's included", cancellation
  policy text, reviews/FAQ are not shown. Improves conversion for a private-driver product.
- [ ] **Visual cohesion** — home page uses a custom dark theme; service/booking/manage pages use the
  plain light brand styling. Restyle the inner guest pages to match.

## Guest accounts (silent auto-create — DONE 2026-06-03)

- [x] Booking now silently creates a passwordless `guest` auth account (role `guest`) and links the
  booking via `bookings.guest_user_id`. Repeat bookings reuse the same account (looked up via the
  `get_user_id_by_email` service-role function). The `handle_new_user` trigger default role was
  changed `admin → guest` so stray signups can't become admins.
- [ ] **Magic-link on `/manage` (DEFERRED until Resend/SMTP is set up — decision 2026-06-03)** —
  Do NOT build a separate "My bookings" page: `/manage` already *is* my-bookings (email → list of
  bookings). Plan is to upgrade `/manage` in place: type email → Supabase
  `signInWithOtp({ email, shouldCreateUser: false, emailRedirectTo })` sends a magic link → guest
  clicks → logged-in session → `/manage` shows their bookings (fetched by `guest_user_id` from their
  JWT), and they stay logged in. This is the secure replacement for today's instant email lookup, and
  the payoff for the silent guest accounts. Show a generic "if you've booked, we've sent a link"
  message (no email enumeration). **BLOCKED ON:** configuring custom SMTP (Resend) in Supabase Auth
  settings + the magic-link email template — Supabase's built-in sender is rate-limited and not for
  production. Until then, `/manage` stays as the instant (insecure) lookup.

## Explicitly out of scope (product decisions, not guardrails)

- Payments (deferred by design)
- i18n EN + JA (discussed; guest site is English-only for now)
- Marketplace self-onboarding UI (data model is ready; no signup flow yet)
- Driver app real-time refresh, automated test suite
