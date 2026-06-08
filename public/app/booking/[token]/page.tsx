import { BookingActions } from '@/components/BookingActions'
import { GuestShell } from '@/components/GuestShell'
import { getBooking } from '@/lib/api'
import { getT } from '@/i18n/server'
import { formatJst } from '@/lib/time'
import Link from 'next/link'
import { notFound } from 'next/navigation'

const STEP_KEYS = ['requested', 'confirmed', 'assigned', 'en_route', 'in_progress', 'completed']

export default async function BookingStatusPage({ params }: { params: { token: string } }) {
  const booking = await getBooking(params.token)
  if (!booking) notFound()
  const { t } = getT()

  const cancelled = booking.status === 'cancelled'
  const currentIdx = STEP_KEYS.indexOf(booking.status)

  return (
    <GuestShell>
      <main className="mx-auto max-w-xl px-6 pb-20">
        <Link href="/" className="text-sm text-sand transition-colors hover:text-amber-light">
          {t('common.allServices')}
        </Link>

        <div className="animate-rise mt-6 rounded-3xl border border-ink-line bg-ink-soft p-7 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sand">{t('booking.booking')}</p>
              <p className="font-display text-xl text-ivory">{booking.booking_ref}</p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                cancelled
                  ? 'border border-red-500/20 bg-red-500/10 text-red-300'
                  : 'border border-amber/25 bg-amber/15 text-amber-light'
              }`}
            >
              {t(`status.${booking.status}`)}
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-light tracking-tight text-ivory">
            {booking.service?.title ?? t('booking.service')}
          </h1>

          {/* Status timeline */}
          {!cancelled && (
            <ol className="mt-7 space-y-3.5 border-l border-ink-line pl-5">
              {STEP_KEYS.map((key, i) => {
                const done = i <= currentIdx
                return (
                  <li key={key} className="relative">
                    <span
                      className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${
                        done ? 'bg-amber ring-4 ring-amber/15' : 'bg-ink-line'
                      }`}
                    />
                    <p className={`text-sm ${done ? 'font-semibold text-ivory' : 'text-sand'}`}>
                      {t(`steps.${key}`)}
                    </p>
                  </li>
                )
              })}
            </ol>
          )}

          {/* Your driver & vehicle (once assigned) */}
          {booking.driver && (
            <div className="mt-7 rounded-2xl border border-ink-line bg-ink/40 p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber">
                {t('booking.yourDriverVehicle')}
              </p>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-ink-line">
                  {booking.driver.photo_url && (
                    <img src={booking.driver.photo_url} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-ivory">{booking.driver.full_name}</p>
                  {booking.driver.languages?.length > 0 && (
                    <p className="text-xs text-sand">{t('booking.speaks', { languages: booking.driver.languages.join(', ') })}</p>
                  )}
                </div>
              </div>
              {booking.vehicle && (
                <div className="mt-3 flex items-center justify-between border-t border-ink-line pt-3 text-sm">
                  <span className="text-ivory-dim">
                    {booking.vehicle.color ? `${booking.vehicle.color} ` : ''}
                    {booking.vehicle.label}
                  </span>
                  {booking.vehicle.plate && (
                    <span className="rounded bg-ink px-2 py-0.5 font-mono text-xs text-ivory-dim ring-1 ring-ink-line">
                      {booking.vehicle.plate}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Details */}
          <dl className="mt-7 space-y-2.5 border-t border-ink-line pt-5 text-sm">
            <Row label={t('booking.guest')} value={booking.guest_name} />
            <Row label={t('booking.date')} value={formatJst(booking.start_datetime)} />
            <Row label={t('booking.pickup')} value={booking.pickup_location} />
            {booking.dropoff_location && <Row label={t('booking.dropoff')} value={booking.dropoff_location} />}
            <Row label={t('booking.guests')} value={t('booking.guestsValue', { pax: booking.pax, luggage: booking.luggage })} />
            {booking.quoted_price != null && (
              <Row
                label={t('booking.quote')}
                value={`${booking.currency} ${Number(booking.quoted_price).toLocaleString()}`}
                highlight
              />
            )}
            {booking.notes && <Row label={t('booking.notes')} value={booking.notes} />}
          </dl>

          <BookingActions booking={booking} token={params.token} />

          <p className="mt-6 text-xs leading-relaxed text-sand">{t('booking.bookmark')}</p>
        </div>
      </main>
    </GuestShell>
  )
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-sand">{label}</dt>
      <dd className={`text-right font-medium ${highlight ? 'text-amber-light' : 'text-ivory'}`}>{value}</dd>
    </div>
  )
}
