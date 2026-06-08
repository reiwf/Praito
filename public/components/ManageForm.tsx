'use client'

import { lookupBookings, type BookingSummary } from '@/app/manage/actions'
import { inputCls, labelCls } from '@/lib/ui'
import { formatJst } from '@/lib/time'
import { useT } from '@/i18n/I18nProvider'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

function fmt(dt: string) {
  return formatJst(dt)
}
function badge(status: string) {
  if (status === 'completed') return 'bg-ink-line text-sand'
  if (status === 'cancelled') return 'bg-red-500/10 text-red-300'
  return 'bg-amber/15 text-amber-light'
}

export function ManageForm() {
  const router = useRouter()
  const { t } = useT()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<BookingSummary[] | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setResults(null)
    const res = await lookupBookings(email.trim())
    setBusy(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    if (res.bookings.length === 0) {
      setError(t('manage.notFound'))
    } else if (res.bookings.length === 1) {
      router.push(`/booking/${res.bookings[0].token}`)
    } else {
      setResults(res.bookings)
    }
  }

  if (results) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-sand">{t('manage.resultsCount', { count: results.length, email })}</p>
        {results.map((b) => (
          <Link
            key={b.token}
            href={`/booking/${b.token}`}
            className="block rounded-2xl border border-ink-line bg-ink/40 p-4 transition-all hover:-translate-y-0.5 hover:border-amber/40"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-lg text-ivory">{b.service_title}</span>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge(b.status)}`}>
                {t(`status.${b.status}`)}
              </span>
            </div>
            <p className="mt-1 text-sm text-sand">{fmt(b.start_datetime)}</p>
            <p className="text-xs text-sand/70">{b.booking_ref}</p>
          </Link>
        ))}
        <button
          onClick={() => {
            setResults(null)
            setEmail('')
          }}
          className="text-sm text-sand underline transition-colors hover:text-amber-light"
        >
          {t('manage.searchAnother')}
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={labelCls}>{t('manage.email')}</label>
        <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-amber py-3 text-sm font-semibold text-gold-ink transition-all hover:bg-amber-light hover:shadow-[0_0_30px_-8px_rgba(232,168,82,0.7)] disabled:opacity-60"
      >
        {busy ? t('manage.finding') : t('manage.find')}
      </button>
    </form>
  )
}
