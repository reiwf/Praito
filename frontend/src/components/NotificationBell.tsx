import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'

interface Notif {
  id: string
  type: string
  title: string
  body: string | null
  booking_id: string | null
  read_at: string | null
  created_at: string
}

function ago(iso: string, t: (k: string, o?: Record<string, unknown>) => string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return t('notifications.justNow')
  const m = Math.floor(s / 60)
  if (m < 60) return t('notifications.minAgo', { count: m })
  const h = Math.floor(m / 60)
  if (h < 24) return t('notifications.hourAgo', { count: h })
  return t('notifications.dayAgo', { count: Math.floor(h / 24) })
}

/** Notification bell + dropdown. Works for any audience via the `endpoint` prop. */
export function NotificationBell({
  endpoint,
  onOpenBooking,
  align = 'right',
}: {
  endpoint: string
  onOpenBooking?: (bookingId: string) => void
  /** Which edge the dropdown aligns to. Use 'left' when the bell sits near the screen's left (e.g. the console sidebar). */
  align?: 'left' | 'right'
}) {
  const { t } = useTranslation()
  const [items, setItems] = useState<Notif[]>([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  async function load() {
    try {
      const r = await api<{ data: Notif[]; unread: number }>(endpoint)
      setItems(r.data)
      setUnread(r.unread)
    } catch {
      /* ignore transient errors */
    }
  }

  useEffect(() => {
    void load()
    const t = setInterval(load, 60_000) // light poll for the badge
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint])

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  async function markAllRead() {
    setUnread(0)
    setItems((xs) => xs.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })))
    try {
      await api(`${endpoint}/read`, { method: 'POST' })
    } catch {
      /* ignore */
    }
  }

  function clickItem(n: Notif) {
    setOpen(false)
    if (n.booking_id && onOpenBooking) onOpenBooking(n.booking_id)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-lg p-2 text-muted transition-all hover:bg-surface2"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" strokeWidth={1.5} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-fg">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute z-30 mt-2 w-80 rounded-2xl border border-line bg-surface p-2 shadow-xl ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-sm font-semibold text-fg">{t('notifications.title')}</span>
            {unread > 0 && (
              <button onClick={markAllRead} className="text-xs font-medium text-accent-strong hover:underline">
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-faint">{t('notifications.empty')}</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => clickItem(n)}
                  className="flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left transition-all hover:bg-surface2"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? 'bg-transparent' : 'bg-accent'}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-fg">{n.title}</span>
                    {n.body && <span className="block truncate text-xs text-muted">{n.body}</span>}
                    <span className="block text-[11px] text-faint">{ago(n.created_at, t)}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
