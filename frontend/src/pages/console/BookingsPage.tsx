import type { BookingStatus, Driver, Vehicle } from '@raito/shared'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookingDrawer } from '../../components/console/BookingDrawer'
import { AdminBooking, badgeClass, fmtDateTime } from '../../components/console/bookingShared'
import { useCrud } from '../../hooks/useCrud'
import { api } from '../../lib/api'

const TABS: { key: string; tKey: string; statuses: BookingStatus[] }[] = [
  { key: 'new', tKey: 'bookings.tabNew', statuses: ['requested'] },
  { key: 'active', tKey: 'bookings.tabActive', statuses: ['confirmed', 'assigned', 'en_route', 'in_progress'] },
  { key: 'completed', tKey: 'bookings.tabCompleted', statuses: ['completed'] },
  { key: 'cancelled', tKey: 'bookings.tabCancelled', statuses: ['cancelled'] },
]

export function BookingsPage() {
  const { items: drivers } = useCrud<Driver>('drivers')
  const { items: vehicles } = useCrud<Vehicle>('vehicles')
  const { t } = useTranslation()
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('new')
  const [selected, setSelected] = useState<AdminBooking | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await api<{ data: AdminBooking[] }>('/admin/bookings')
      setBookings(res.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function onChanged(updated: AdminBooking) {
    void load()
    setSelected(updated)
  }

  const visible = bookings.filter((b) => TABS.find((x) => x.key === tab)?.statuses.includes(b.status))

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <header className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{t('bookings.title')}</h1>
        <p className="text-sm text-muted">{t('bookings.subtitle')}</p>
      </header>

      <div className="mb-5 flex gap-1 border-b border-line">
        {TABS.map((x) => {
          const count = bookings.filter((b) => x.statuses.includes(b.status)).length
          return (
            <button
              key={x.key}
              onClick={() => setTab(x.key)}
              className={`relative px-4 py-2 text-sm font-medium transition-all ${
                tab === x.key ? 'text-accent-strong' : 'text-muted hover:text-fg'
              }`}
            >
              {t(x.tKey)} <span className="text-xs text-faint">({count})</span>
              {tab === x.key && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded bg-accent" />}
            </button>
          )
        })}
      </div>

      {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
      {loading ? (
        <p className="text-sm text-faint">{t('common.loading')}</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-faint">{t('bookings.none')}</p>
      ) : (
        <div className="space-y-3">
          {visible.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelected(b)}
              className="flex w-full items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition-all hover:border-accent/40 hover:shadow-md"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-fg">{b.guest_name}</span>
                  <span className="text-xs text-faint">{b.booking_ref}</span>
                </div>
                <p className="truncate text-sm text-muted">
                  {b.service?.title} · {fmtDateTime(b.start_datetime)}
                </p>
                <p className="truncate text-xs text-faint">
                  {t('bookings.guests')}: {b.pax} · {b.pickup_location}
                  {b.driver ? ` · ${b.driver.full_name}` : ''}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${badgeClass(b.status)}`}>
                {t(`status.${b.status}`)}
              </span>
            </button>
          ))}
        </div>
      )}

      <BookingDrawer
        booking={selected}
        drivers={drivers}
        vehicles={vehicles}
        onClose={() => setSelected(null)}
        onChanged={onChanged}
      />
    </div>
  )
}
