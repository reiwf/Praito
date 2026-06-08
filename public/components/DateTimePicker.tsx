'use client'

import { useEffect, useRef, useState } from 'react'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type Parts = { y: number; mo: number; da: number; hh: number; mm: number }

const p2 = (n: number) => String(n).padStart(2, '0')

function parse(s: string): Parts | null {
  if (!s) return null
  const [d, t] = s.split('T')
  if (!d || !t) return null
  const [y, mo, da] = d.split('-').map(Number)
  const [hh, mm] = t.split(':').map(Number)
  if ([y, mo, da, hh, mm].some((n) => Number.isNaN(n))) return null
  return { y, mo: mo - 1, da, hh, mm }
}

function fmt(y: number, mo: number, da: number, hh: number, mm: number) {
  return `${y}-${p2(mo + 1)}-${p2(da)}T${p2(hh)}:${p2(mm)}`
}

/** Custom dark date + time picker. Reads/writes a "YYYY-MM-DDTHH:mm" (JST wall-clock) string. */
export function DateTimePicker({
  value,
  onChange,
  min,
}: {
  value: string
  onChange: (v: string) => void
  min?: string
}) {
  const sel = parse(value)
  const mn = min ? parse(min) : null

  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const [view, setView] = useState(() => {
    const init = sel ?? mn
    if (init) return { y: init.y, mo: init.mo }
    const now = new Date()
    return { y: now.getFullYear(), mo: now.getMonth() }
  })

  // Once the (client-computed) min arrives, snap an empty calendar to that month.
  useEffect(() => {
    if (!sel && mn) setView({ y: mn.y, mo: mn.mo })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min])

  // Close on outside click.
  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const firstDow = new Date(view.y, view.mo, 1).getDay()
  const daysIn = new Date(view.y, view.mo + 1, 0).getDate()
  const canPrev = !mn || view.y > mn.y || (view.y === mn.y && view.mo > mn.mo)

  function beforeMin(da: number) {
    if (!mn) return false
    if (view.y !== mn.y) return view.y < mn.y
    if (view.mo !== mn.mo) return view.mo < mn.mo
    return da < mn.da
  }

  function go(delta: number) {
    setView((v) => {
      const m = v.mo + delta
      return { y: v.y + Math.floor(m / 12), mo: ((m % 12) + 12) % 12 }
    })
  }

  function pickDay(da: number) {
    let hh = sel?.hh ?? 9
    let mm = sel?.mm ?? 0
    if (mn && view.y === mn.y && view.mo === mn.mo && da === mn.da) {
      if (hh < mn.hh || (hh === mn.hh && mm < mn.mm)) {
        hh = mn.hh
        mm = Math.ceil(mn.mm / 15) * 15
        if (mm >= 60) {
          mm = 0
          hh += 1
        }
      }
    }
    onChange(fmt(view.y, view.mo, da, hh, mm))
  }

  const isMinSelDay = !!(sel && mn && sel.y === mn.y && sel.mo === mn.mo && sel.da === mn.da)

  let hours = Array.from({ length: 24 }, (_, i) => i).filter((h) => !isMinSelDay || h >= mn!.hh)
  if (sel && !hours.includes(sel.hh)) hours = [...hours, sel.hh].sort((a, b) => a - b)

  let minutes = [0, 15, 30, 45].filter((m) => !(isMinSelDay && sel!.hh === mn!.hh) || m >= mn!.mm)
  if (sel && !minutes.includes(sel.mm)) minutes = [...minutes, sel.mm].sort((a, b) => a - b)

  function setHour(h: number) {
    if (!sel) return
    let mm = sel.mm
    if (isMinSelDay && h === mn!.hh && mm < mn!.mm) mm = Math.min(45, Math.ceil(mn!.mm / 15) * 15)
    onChange(fmt(sel.y, sel.mo, sel.da, h, mm))
  }
  function setMinute(m: number) {
    if (!sel) return
    onChange(fmt(sel.y, sel.mo, sel.da, sel.hh, m))
  }

  const label = sel
    ? `${WEEKDAYS[new Date(sel.y, sel.mo, sel.da).getDay()]}, ${sel.da} ${MONTHS_SHORT[sel.mo]} ${sel.y} · ${p2(sel.hh)}:${p2(sel.mm)}`
    : 'Select date & time'

  const selectCls =
    'rounded-lg border border-ink-line bg-ink px-2 py-1.5 text-sm text-ivory transition-colors focus:border-amber/60 focus:outline-none disabled:opacity-40'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between rounded-xl border bg-ink px-3.5 py-2.5 text-left text-sm transition-colors ${
          open ? 'border-amber/60' : 'border-ink-line'
        } ${sel ? 'text-ivory' : 'text-sand/70'}`}
      >
        <span>{label}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shrink-0 text-amber">
          <path
            d="M8 2v3M16 2v3M3 9h18M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute z-20 mt-2 w-full min-w-[288px] rounded-2xl border border-ink-line bg-ink-soft p-4 shadow-[var(--card-shadow)]">
          {/* Month nav */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => canPrev && go(-1)}
              disabled={!canPrev}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-sand transition-colors hover:bg-amber/10 hover:text-amber-light disabled:opacity-30 disabled:hover:bg-transparent"
            >
              ‹
            </button>
            <span className="font-display text-sm text-ivory">
              {MONTHS[view.mo]} {view.y}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-sand transition-colors hover:bg-amber/10 hover:text-amber-light"
            >
              ›
            </button>
          </div>

          {/* Weekday header */}
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-sand">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDow }).map((_, i) => (
              <span key={`b${i}`} />
            ))}
            {Array.from({ length: daysIn }, (_, i) => i + 1).map((da) => {
              const disabled = beforeMin(da)
              const isSel = sel && sel.y === view.y && sel.mo === view.mo && sel.da === da
              return (
                <button
                  key={da}
                  type="button"
                  disabled={disabled}
                  onClick={() => pickDay(da)}
                  className={`flex h-9 items-center justify-center rounded-lg text-sm transition-colors ${
                    isSel
                      ? 'bg-amber font-semibold text-gold-ink'
                      : disabled
                        ? 'text-sand/25'
                        : 'text-ivory hover:bg-amber/15 hover:text-amber-light'
                  }`}
                >
                  {da}
                </button>
              )
            })}
          </div>

          {/* Time */}
          <div className="mt-4 flex items-center gap-2 border-t border-ink-line pt-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sand">
              {sel ? 'Time' : 'Pick a day'}
            </span>
            <div className="ml-auto flex items-center gap-1.5">
              <select disabled={!sel} value={sel ? sel.hh : ''} onChange={(e) => setHour(Number(e.target.value))} className={selectCls}>
                {!sel && <option value="">--</option>}
                {hours.map((h) => (
                  <option key={h} value={h}>
                    {p2(h)}
                  </option>
                ))}
              </select>
              <span className="text-sand">:</span>
              <select disabled={!sel} value={sel ? sel.mm : ''} onChange={(e) => setMinute(Number(e.target.value))} className={selectCls}>
                {!sel && <option value="">--</option>}
                {minutes.map((m) => (
                  <option key={m} value={m}>
                    {p2(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-4 w-full rounded-lg bg-amber/15 py-2 text-sm font-medium text-amber-light transition-colors hover:bg-amber/25"
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}
