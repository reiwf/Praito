'use client'

import type { Service } from '@raito/shared'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { submitBooking } from '../app/services/[slug]/actions'
import { jstInputToISO, jstInputValue } from '@/lib/time'
import { inputCls, labelCls } from '@/lib/ui'
import { DateTimePicker } from '@/components/DateTimePicker'
import { NumberStepper } from '@/components/NumberStepper'
import { useT } from '@/i18n/I18nProvider'

export function BookingForm({ service }: { service: Service }) {
  const router = useRouter()
  const { t } = useT()
  const isTour = service.service_type === 'tour'
  const durationUnit = service.pricing_unit === 'per_day' ? t('form.days') : t('form.hours')

  const [form, setForm] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    pax: 1,
    luggage: 0,
    pickup_location: '',
    dropoff_location: '',
    start_datetime: '',
    duration: service.min_duration,
    notes: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [minDt, setMinDt] = useState('')

  // Earliest selectable time = now, in JST (set on the client to avoid SSR mismatch).
  useEffect(() => setMinDt(jstInputValue(new Date())), [])

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  const estimate = service.base_price * Number(form.duration || 0)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.start_datetime) {
      setError(t('form.chooseDateTime'))
      return
    }
    setBusy(true)
    const result = await submitBooking({
      service_id: service.id,
      guest_name: form.guest_name,
      guest_email: form.guest_email,
      guest_phone: form.guest_phone || undefined,
      pax: Number(form.pax),
      luggage: Number(form.luggage),
      pickup_location: form.pickup_location,
      dropoff_location: form.dropoff_location || undefined,
      start_datetime: jstInputToISO(form.start_datetime),
      duration: Number(form.duration),
      notes: form.notes || undefined,
    })
    setBusy(false)
    if (result.ok) router.push(`/booking/${result.token}`)
    else setError(result.error)
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className={labelCls}>{t('form.fullName')}</label>
          <input className={inputCls} value={form.guest_name} onChange={(e) => set('guest_name', e.target.value)} required />
        </div>
        <div>
          <label className={labelCls}>{t('form.email')}</label>
          <input type="email" className={inputCls} value={form.guest_email} onChange={(e) => set('guest_email', e.target.value)} required />
        </div>
        <div>
          <label className={labelCls}>{t('form.phone')}</label>
          <input className={inputCls} value={form.guest_phone} onChange={(e) => set('guest_phone', e.target.value)} />
        </div>
      </div>

      <div>
        <label className={labelCls}>{t('form.pickup')}</label>
        <input className={inputCls} value={form.pickup_location} onChange={(e) => set('pickup_location', e.target.value)} placeholder={t('form.pickupPlaceholder')} required />
      </div>

      {!isTour && (
        <div>
          <label className={labelCls}>{t('form.dropoff')}</label>
          <input className={inputCls} value={form.dropoff_location} onChange={(e) => set('dropoff_location', e.target.value)} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className={labelCls}>{t('form.dateTime')}</label>
          <DateTimePicker value={form.start_datetime} onChange={(v) => set('start_datetime', v)} min={minDt} />
        </div>
        <div>
          <label className={labelCls}>{t('form.duration', { unit: durationUnit })}</label>
          <NumberStepper
            value={form.duration}
            onChange={(n) => set('duration', n)}
            min={service.min_duration}
            step={service.pricing_unit === 'per_day' ? 1 : 0.5}
          />
        </div>
        <div>
          <label className={labelCls}>{t('form.guests')}</label>
          <NumberStepper value={form.pax} onChange={(n) => set('pax', n)} min={1} max={service.max_pax} />
        </div>
        <div>
          <label className={labelCls}>{t('form.luggage')}</label>
          <NumberStepper value={form.luggage} onChange={(n) => set('luggage', n)} min={0} />
        </div>
      </div>

      <div>
        <label className={labelCls}>{t('form.notes')}</label>
        <textarea className={`${inputCls} min-h-[72px]`} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder={t('form.notesPlaceholder')} />
      </div>

      <div className="flex items-center justify-between rounded-xl border border-amber/20 bg-amber/10 px-4 py-3">
        <span className="text-sm text-ivory-dim">{t('form.estimated')}</span>
        <span className="font-display text-lg text-amber-light">
          {service.currency} {estimate.toLocaleString()}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-sand">{t('form.disclaimer')}</p>

      {error && <p className="text-sm text-red-300">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-amber py-3 text-sm font-semibold text-gold-ink transition-all hover:bg-amber-light hover:shadow-[0_0_30px_-8px_rgba(232,168,82,0.7)] disabled:opacity-60"
      >
        {busy ? t('form.submitting') : t('form.submit')}
      </button>
    </form>
  )
}
