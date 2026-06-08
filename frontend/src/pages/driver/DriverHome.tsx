import type { BookingStatus } from '@raito/shared'
import { Car, Clock, MapPin, Phone, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { NotificationBell } from '../../components/NotificationBell'
import { LanguageToggle } from '../../components/ui/LanguageToggle'
import { ThemeToggle } from '../../components/ui/ThemeToggle'
import { useAuth } from '../../contexts/AuthContext'
import { api } from '../../lib/api'
import { formatJst } from '../../lib/time'

interface DriverBooking {
  id: string
  booking_ref: string
  status: BookingStatus
  assignment_status: string
  guest_name: string
  guest_phone: string | null
  pax: number
  luggage: number
  pickup_location: string
  dropoff_location: string | null
  start_datetime: string
  duration: number
  notes: string | null
  quoted_price: number | null
  currency: string
  service: { title: string } | null
  vehicle: { label: string; plate: string | null } | null
}

function nextAction(status: BookingStatus): { to: BookingStatus; tKey: string } | null {
  if (status === 'assigned') return { to: 'en_route', tKey: 'driver.onMyWay' }
  if (status === 'en_route') return { to: 'in_progress', tKey: 'driver.pickedUp' }
  if (status === 'in_progress') return { to: 'completed', tKey: 'driver.complete' }
  return null
}

export function DriverHome() {
  const { session, signOut } = useAuth()
  const { t } = useTranslation()
  const [bookings, setBookings] = useState<DriverBooking[]>([])
  const [hasProfile, setHasProfile] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<DriverBooking | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const [me, bk] = await Promise.all([
        api<{ data: unknown }>('/driver/me'),
        api<{ data: DriverBooking[] }>('/driver/bookings'),
      ])
      setHasProfile(me.data != null)
      setBookings(bk.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function act(path: string, body?: unknown) {
    if (!selected) return
    setBusy(true)
    setError(null)
    try {
      const res = await api<{ data: DriverBooking }>(`/driver/bookings/${selected.id}/${path}`, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      })
      await load()
      if (path === 'decline') setSelected(null)
      else setSelected(res.data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const offered = bookings.filter((b) => b.assignment_status === 'offered')
  const active = bookings.filter((b) => b.assignment_status === 'accepted' && b.status !== 'completed')
  const done = bookings.filter((b) => b.status === 'completed')
  const action = selected ? nextAction(selected.status) : null

  return (
    <div className="mx-auto min-h-screen max-w-md bg-bg px-5 py-7">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Car className="h-6 w-6 text-accent" strokeWidth={1.5} />
          <div>
            <h1 className="font-display text-lg font-semibold leading-tight tracking-tight text-fg">{t('driver.myTrips')}</h1>
            <p className="text-xs text-faint">{session?.user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <NotificationBell endpoint="/driver/notifications" />
          <LanguageToggle />
          <ThemeToggle />
          <button onClick={signOut} className="text-sm text-muted underline">
            {t('common.signOut')}
          </button>
        </div>
      </header>

      {error && <p className="mb-3 text-sm text-rose-600 dark:text-rose-300">{error}</p>}

      {loading ? (
        <p className="text-sm text-faint">{t('common.loading')}</p>
      ) : hasProfile === false ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm text-faint">
          {t('driver.notLinked')}
        </div>
      ) : (
        <div className="space-y-6">
          <Section title={t('driver.offered')} trips={offered} onPick={setSelected} highlight />
          <Section title={t('driver.upcoming')} trips={active} onPick={setSelected} />
          <Section title={t('driver.completedSection')} trips={done} onPick={setSelected} muted />
          {bookings.length === 0 && <p className="text-sm text-faint">{t('driver.noTrips')}</p>}
        </div>
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected ? selected.booking_ref : ''}>
        {selected && (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">
                {t(`status.${selected.status}`)}
              </p>
              <h2 className="font-display text-lg font-semibold text-fg">{selected.service?.title}</h2>
            </div>

            <div className="space-y-3 rounded-xl bg-surface2 p-4 text-sm">
              <InfoRow icon={Clock} text={formatJst(selected.start_datetime)} />
              <InfoRow icon={MapPin} text={selected.pickup_location} />
              {selected.dropoff_location && <InfoRow icon={MapPin} text={`→ ${selected.dropoff_location}`} />}
              <InfoRow
                icon={Users}
                text={t('driver.guestPax', { guest: selected.guest_name, pax: selected.pax, luggage: selected.luggage })}
              />
              {selected.vehicle && (
                <InfoRow icon={Car} text={`${selected.vehicle.label}${selected.vehicle.plate ? ` (${selected.vehicle.plate})` : ''}`} />
              )}
              {selected.guest_phone && (
                <a href={`tel:${selected.guest_phone}`} className="flex items-center gap-2 text-accent-strong">
                  <Phone className="h-4 w-4" /> {selected.guest_phone}
                </a>
              )}
            </div>

            {selected.notes && (
              <p className="rounded-xl bg-amber-500/12 p-3 text-sm text-amber-700 dark:text-amber-200">{selected.notes}</p>
            )}
            {selected.quoted_price != null && (
              <p className="text-sm text-muted">
                {t('driver.quote')}: <span className="font-semibold text-fg">{selected.currency} {Number(selected.quoted_price).toLocaleString()}</span>
              </p>
            )}

            {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

            <div className="space-y-2 pt-2">
              {selected.assignment_status === 'offered' ? (
                <>
                  <Button onClick={() => act('accept')} disabled={busy} className="w-full">
                    {t('driver.accept')}
                  </Button>
                  <Button variant="danger" onClick={() => act('decline')} disabled={busy} className="w-full">
                    {t('driver.decline')}
                  </Button>
                </>
              ) : action ? (
                <Button onClick={() => act('status', { to_status: action.to })} disabled={busy} className="w-full">
                  {t(action.tKey)}
                </Button>
              ) : (
                <p className="text-center text-sm text-faint">{t('driver.tripDone', { status: t(`status.${selected.status}`) })}</p>
              )}
            </div>
          </>
        )}
      </Drawer>
    </div>
  )
}

function Section({
  title,
  trips,
  onPick,
  highlight,
  muted,
}: {
  title: string
  trips: DriverBooking[]
  onPick: (b: DriverBooking) => void
  highlight?: boolean
  muted?: boolean
}) {
  const { t } = useTranslation()
  if (trips.length === 0) return null
  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-faint">{title}</h2>
      <div className="space-y-2">
        {trips.map((b) => (
          <button
            key={b.id}
            onClick={() => onPick(b)}
            className={`w-full rounded-2xl border bg-surface p-4 text-left shadow-sm transition-all hover:shadow-md ${
              highlight ? 'border-accent/40 ring-1 ring-accent/20' : 'border-line'
            } ${muted ? 'opacity-70' : ''}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-fg">{b.service?.title}</span>
              <span className="text-xs text-faint">{t(`status.${b.status}`)}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{formatJst(b.start_datetime)}</p>
            <p className="truncate text-xs text-faint">{b.pickup_location} · {b.guest_name}</p>
          </button>
        ))}
      </div>
    </section>
  )
}

function InfoRow({ icon: Icon, text }: { icon: typeof Clock; text: string }) {
  return (
    <div className="flex items-center gap-2 text-fg">
      <Icon className="h-4 w-4 shrink-0 text-faint" />
      <span>{text}</span>
    </div>
  )
}
