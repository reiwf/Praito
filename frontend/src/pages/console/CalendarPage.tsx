import type { BookingStatus, Driver, Vehicle } from '@raito/shared'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookingDrawer } from '../../components/console/BookingDrawer'
import { AdminBooking } from '../../components/console/bookingShared'
import { useCrud } from '../../hooks/useCrud'
import { api } from '../../lib/api'
import { jstAddDays, jstDateLabel, jstStartOfDay, jstTime } from '../../lib/time'

type Mode = 'day' | 'week' | '14day'

const MODES: Record<Mode, { label: string; days: number; pxPerDay: number; step: number }> = {
  day: { label: 'Day', days: 1, pxPerDay: 24 * 56, step: 1 },
  week: { label: 'Week', days: 7, pxPerDay: 170, step: 7 },
  '14day': { label: '14 days', days: 14, pxPerDay: 96, step: 14 },
}

const LABEL_W = 150
const BAR_H = 26
const BAR_GAP = 4
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MS_HOUR = 3600000

const BAR_COLOR: Record<BookingStatus, string> = {
  requested: 'bg-amber-400',
  confirmed: 'bg-sky-500',
  assigned: 'bg-indigo-500',
  en_route: 'bg-violet-500',
  in_progress: 'bg-emerald-500',
  completed: 'bg-gray-400',
  cancelled: 'bg-rose-400',
}

/** A booking's absolute time bounds. per_day bookings snap to whole JST days. */
function bounds(b: AdminBooking) {
  const start = new Date(b.start_datetime)
  const fullDay = b.service?.pricing_unit === 'per_day'
  if (fullDay) {
    const bs = jstStartOfDay(start)
    return { bs, be: jstAddDays(bs, Math.max(1, Math.round(b.duration))), fullDay }
  }
  return { bs: start, be: new Date(start.getTime() + b.duration * MS_HOUR), fullDay }
}

export function CalendarPage() {
  const { items: vehicles } = useCrud<Vehicle>('vehicles')
  const { items: drivers } = useCrud<Driver>('drivers')
  const { t } = useTranslation()
  const [mode, setMode] = useState<Mode>('day')
  const [anchor, setAnchor] = useState(() => jstStartOfDay(new Date()))
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<AdminBooking | null>(null)

  const cfg = MODES[mode]
  const rangeStart = anchor
  const rangeEnd = jstAddDays(anchor, cfg.days)
  const pxPerHour = cfg.pxPerDay / 24
  const timelineW = cfg.days * cfg.pxPerDay

  async function load() {
    setLoading(true)
    try {
      const from = jstAddDays(rangeStart, -2).toISOString()
      const to = jstAddDays(rangeEnd, 1).toISOString()
      const res = await api<{ data: AdminBooking[] }>(
        `/admin/bookings?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      )
      setBookings(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, mode])

  // Bookings overlapping the visible range.
  const onRange = useMemo(
    () =>
      bookings.filter((b) => {
        if (b.status === 'cancelled') return false
        const { bs, be } = bounds(b)
        return be.getTime() > rangeStart.getTime() && bs.getTime() < rangeEnd.getTime()
      }),
    [bookings, rangeStart, rangeEnd],
  )

  /** Position within the visible range, in hours from rangeStart (clamped). */
  function span(b: AdminBooking) {
    const { bs, be, fullDay } = bounds(b)
    const cs = Math.max(bs.getTime(), rangeStart.getTime())
    const ce = Math.min(be.getTime(), rangeEnd.getTime())
    const startH = (cs - rangeStart.getTime()) / MS_HOUR
    const durH = Math.max((ce - cs) / MS_HOUR, 0.75)
    return { startH, durH, fullDay }
  }

  function toLanes(items: AdminBooking[]) {
    const spans = items.map((b) => ({ b, ...span(b) })).sort((a, z) => a.startH - z.startH)
    const laneEnds: number[] = []
    const placed = spans.map((it) => {
      let lane = laneEnds.findIndex((end) => end <= it.startH + 0.001)
      if (lane === -1) {
        lane = laneEnds.length
        laneEnds.push(0)
      }
      laneEnds[lane] = it.startH + it.durH
      return { ...it, lane }
    })
    return { placed, laneCount: Math.max(1, laneEnds.length) }
  }

  const activeVehicles = vehicles.filter((v) => v.status === 'active')
  const rows = [
    {
      key: 'unassigned',
      label: t('calendar.unassigned'),
      muted: true,
      items: onRange.filter((b) => !b.assigned_vehicle_id && b.status !== 'completed'),
    },
    ...activeVehicles.map((v) => ({
      key: v.id,
      label: v.label,
      muted: false,
      items: onRange.filter((b) => b.assigned_vehicle_id === v.id),
    })),
  ]

  // Column ticks: hours (day mode) or days (week / 14-day).
  const ticks =
    mode === 'day'
      ? HOURS.map((h) => ({ left: h * pxPerHour, label: String(h).padStart(2, '0') }))
      : Array.from({ length: cfg.days }, (_, d) => ({
          left: d * cfg.pxPerDay,
          label: jstDateLabel(jstAddDays(rangeStart, d), { weekday: 'short', day: 'numeric' }),
        }))

  const rangeLabel =
    mode === 'day'
      ? jstDateLabel(rangeStart, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
      : `${jstDateLabel(rangeStart, { day: 'numeric', month: 'short' })} – ${jstDateLabel(
          jstAddDays(rangeStart, cfg.days - 1),
          { day: 'numeric', month: 'short' },
        )}`

  function onChanged(updated: AdminBooking) {
    void load()
    setSelected(updated)
  }

  return (
    <div className="mx-auto max-w-6xl px-8 py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{t('calendar.title')}</h1>
          <p className="text-sm text-muted">{t('calendar.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Zoom toggle */}
          <div className="flex rounded-xl border border-line p-0.5">
            {(Object.keys(MODES) as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                  mode === m ? 'bg-accent text-accent-fg' : 'text-muted hover:bg-surface2'
                }`}
              >
                {t(`calendar.${m}`)}
              </button>
            ))}
          </div>
          {/* Date nav */}
          <div className="flex items-center gap-2">
            <button onClick={() => setAnchor(jstAddDays(anchor, -cfg.step))} className="rounded-lg border border-line p-2 text-fg hover:bg-surface2">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setAnchor(jstStartOfDay(new Date()))}
              className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-fg hover:bg-surface2"
            >
              {t('common.today')}
            </button>
            <button onClick={() => setAnchor(jstAddDays(anchor, cfg.step))} className="rounded-lg border border-line p-2 text-fg hover:bg-surface2">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <p className="mb-3 text-sm font-semibold text-fg">{rangeLabel}</p>

      {loading ? (
        <p className="text-sm text-faint">{t('common.loading')}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
          <div style={{ width: LABEL_W + timelineW }}>
            {/* Header ticks */}
            <div className="flex border-b border-line bg-surface2">
              <div style={{ width: LABEL_W }} className="shrink-0 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-faint">
                {t('calendar.vehicle')}
              </div>
              <div className="relative" style={{ width: timelineW, height: 32 }}>
                {ticks.map((t, i) => (
                  <div
                    key={i}
                    className="absolute top-0 h-full border-l border-line text-[11px] text-faint"
                    style={{ left: t.left }}
                  >
                    <span className="pl-1 whitespace-nowrap">{t.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rows */}
            {rows.map((row) => {
              const { placed, laneCount } = toLanes(row.items)
              const rowH = laneCount * (BAR_H + BAR_GAP) + BAR_GAP
              return (
                <div key={row.key} className="flex border-b border-line last:border-b-0">
                  <div
                    style={{ width: LABEL_W, minHeight: rowH }}
                    className={`flex shrink-0 items-center px-3 text-sm font-medium ${row.muted ? 'text-faint' : 'text-fg'}`}
                  >
                    <span className="truncate">{row.label}</span>
                  </div>
                  <div className="relative" style={{ width: timelineW, height: rowH }}>
                    {ticks.map((t, i) => (
                      <div key={i} className="absolute top-0 h-full border-l border-line/60" style={{ left: t.left }} />
                    ))}
                    {placed.map(({ b, startH, durH, fullDay, lane }) => (
                      <button
                        key={b.id}
                        onClick={() => setSelected(b)}
                        title={`${b.guest_name} · ${b.service?.title ?? ''}`}
                        className={`absolute flex items-center overflow-hidden rounded-md px-2 text-left text-[11px] font-medium text-white shadow-sm transition-all hover:brightness-95 ${BAR_COLOR[b.status]}`}
                        style={{
                          left: startH * pxPerHour + 2,
                          width: Math.max(durH * pxPerHour - 4, 34),
                          top: lane * (BAR_H + BAR_GAP) + BAR_GAP,
                          height: BAR_H,
                        }}
                      >
                        <span className="truncate">
                          {fullDay ? t('calendar.fullDay') : jstTime(b.start_datetime)} · {b.guest_name}
                        </span>
                      </button>
                    ))}
                    {row.items.length === 0 && (
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-faint">—</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
        {(['requested', 'confirmed', 'assigned', 'en_route', 'in_progress', 'completed'] as BookingStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded ${BAR_COLOR[s]}`} /> {t(`status.${s}`)}
          </span>
        ))}
      </div>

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
