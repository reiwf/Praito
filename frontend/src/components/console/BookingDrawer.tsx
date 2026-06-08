import { BOOKING_TRANSITIONS, type BookingStatus, type Driver, type Vehicle } from '@raito/shared'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { NumberField, SelectField } from '../ui/Field'
import { AdminBooking, HistoryRow, badgeClass, fmtDateTime } from './bookingShared'

/**
 * Shared booking management drawer — assign driver/vehicle, set quote, confirm,
 * advance the status pipeline, cancel. Used by both the Bookings list and the Calendar.
 * Calls `onChanged` with the updated booking after every action so the parent can refresh.
 */
export function BookingDrawer({
  booking,
  drivers,
  vehicles,
  onClose,
  onChanged,
}: {
  booking: AdminBooking | null
  drivers: Driver[]
  vehicles: Vehicle[]
  onClose: () => void
  onChanged: (b: AdminBooking) => void
}) {
  const { t } = useTranslation()
  const [driverId, setDriverId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [quote, setQuote] = useState('')
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!booking) return
    setDriverId(booking.assigned_driver_id ?? '')
    setVehicleId(booking.assigned_vehicle_id ?? '')
    setQuote(booking.quoted_price != null ? String(booking.quoted_price) : '')
    setError(null)
    setHistory([])
    api<{ data: AdminBooking & { history: HistoryRow[] } }>(`/admin/bookings/${booking.id}`)
      .then((r) => setHistory(r.data.history ?? []))
      .catch(() => {})
    // Only re-init when switching to a different booking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking?.id])

  if (!booking) return null

  async function act(fn: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      const res = (await fn()) as { data: AdminBooking }
      onChanged(res.data)
      const detail = await api<{ data: AdminBooking & { history: HistoryRow[] } }>(
        `/admin/bookings/${res.data.id}`,
      )
      setHistory(detail.data.history ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const body = () => ({
    assigned_driver_id: driverId || null,
    assigned_vehicle_id: vehicleId || null,
    quoted_price: quote ? Number(quote) : null,
  })
  const confirm = () =>
    act(() => api(`/admin/bookings/${booking.id}/confirm`, { method: 'POST', body: JSON.stringify(body()) }))
  const saveAssignment = () =>
    act(() => api(`/admin/bookings/${booking.id}`, { method: 'PATCH', body: JSON.stringify(body()) }))
  const transition = (to: BookingStatus) =>
    act(() => api(`/admin/bookings/${booking.id}/status`, { method: 'POST', body: JSON.stringify({ to_status: to }) }))

  const driverOptions = [
    { value: '', label: t('common.unassigned') },
    ...drivers.map((d) => ({ value: d.id, label: d.full_name })),
  ]
  const vehicleOptions = [
    { value: '', label: t('common.unassigned') },
    ...vehicles.map((v) => ({ value: v.id, label: v.label })),
  ]
  const nextStatuses = BOOKING_TRANSITIONS[booking.status]

  return (
    <Drawer open onClose={onClose} title={`${booking.guest_name} · ${booking.booking_ref}`}>
      <div className="flex items-center justify-between">
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${badgeClass(booking.status)}`}>
          {t(`status.${booking.status}`)}
        </span>
        <span className="text-sm text-faint">{booking.service?.title}</span>
      </div>

      <dl className="space-y-2 rounded-xl bg-surface2 p-4 text-sm">
        <Row label={t('bookings.when')} value={fmtDateTime(booking.start_datetime)} />
        <Row label={t('bookings.duration')} value={`${booking.duration}`} />
        <Row label={t('bookings.pickup')} value={booking.pickup_location} />
        {booking.dropoff_location && <Row label={t('bookings.dropoff')} value={booking.dropoff_location} />}
        <Row label={t('bookings.guests')} value={t('bookings.paxBags', { pax: booking.pax, luggage: booking.luggage })} />
        <Row label={t('bookings.email')} value={booking.guest_email} />
        {booking.guest_phone && <Row label={t('bookings.phone')} value={booking.guest_phone} />}
        {booking.notes && <Row label={t('bookings.notes')} value={booking.notes} />}
      </dl>

      <SelectField label={t('bookings.driver')} value={driverId} onChange={(e) => setDriverId(e.target.value)} options={driverOptions} />
      <SelectField label={t('bookings.vehicle')} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} options={vehicleOptions} />
      <NumberField label={t('bookings.quote', { currency: booking.currency })} value={quote} onChange={(e) => setQuote(e.target.value)} />

      <div className="flex flex-wrap gap-2 pt-1">
        {booking.status === 'requested' ? (
          <Button onClick={confirm} disabled={busy}>
            {busy ? t('common.working') : t('bookings.confirmAndNotify')}
          </Button>
        ) : (
          <Button variant="secondary" onClick={saveAssignment} disabled={busy}>
            {t('bookings.saveAssignment')}
          </Button>
        )}
        {nextStatuses
          .filter((s) => s !== 'cancelled' && !(booking.status === 'requested' && s === 'confirmed'))
          .map((s) => (
            <Button key={s} variant="secondary" onClick={() => transition(s)} disabled={busy}>
              {t('bookings.markStatus', { status: t(`status.${s}`) })}
            </Button>
          ))}
        {nextStatuses.includes('cancelled') && (
          <Button variant="danger" onClick={() => transition('cancelled')} disabled={busy}>
            {t('bookings.cancelBooking')}
          </Button>
        )}
      </div>

      {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

      {history.length > 0 && (
        <div className="pt-2">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-faint">{t('bookings.history')}</p>
          <ol className="space-y-2 border-l border-line pl-4">
            {history.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent" />
                <p className="text-sm font-medium text-fg">
                  {h.from_status ? `${t(`status.${h.from_status}`)} → ` : ''}
                  {t(`status.${h.to_status}`)}
                </p>
                <p className="text-xs text-faint">
                  {fmtDateTime(h.created_at)}
                  {h.note ? ` · ${h.note}` : ''}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Drawer>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-fg">{value}</dd>
    </div>
  )
}
