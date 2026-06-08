'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { BookingView } from '@/lib/api'
import { cancelBooking, updateBooking } from '@/app/booking/[token]/actions'
import { jstInputToISO, jstInputValue } from '@/lib/time'
import { inputCls, labelCls } from '@/lib/ui'
import { DateTimePicker } from '@/components/DateTimePicker'
import { NumberStepper } from '@/components/NumberStepper'
import { useT } from '@/i18n/I18nProvider'

export function BookingActions({ booking, token }: { booking: BookingView; token: string }) {
  const router = useRouter()
  const { t } = useT()
  const editable = !['in_progress', 'completed', 'cancelled'].includes(booking.status)
  const cancellable = booking.status === 'requested'
  const isTour = booking.service?.service_type === 'tour'
  const isDay = booking.service?.pricing_unit === 'per_day'
  const unitLabel = isDay ? t('form.days') : t('form.hours')

  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [minDt, setMinDt] = useState('')
  useEffect(() => setMinDt(jstInputValue(new Date())), [])

  const [form, setForm] = useState({
    guest_name: booking.guest_name,
    guest_phone: booking.guest_phone ?? '',
    pickup_location: booking.pickup_location,
    dropoff_location: booking.dropoff_location ?? '',
    start_datetime: jstInputValue(new Date(booking.start_datetime)),
    duration: booking.duration,
    pax: booking.pax,
    luggage: booking.luggage,
    notes: booking.notes ?? '',
  })
  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  async function save() {
    if (!form.start_datetime) {
      setError(t('actions.chooseDateTime'))
      return
    }
    setBusy(true)
    setError(null)
    const res = await updateBooking(token, {
      guest_name: form.guest_name,
      guest_phone: form.guest_phone || null,
      pickup_location: form.pickup_location,
      dropoff_location: form.dropoff_location || null,
      start_datetime: jstInputToISO(form.start_datetime),
      duration: Number(form.duration),
      pax: Number(form.pax),
      luggage: Number(form.luggage),
      notes: form.notes || null,
    })
    setBusy(false)
    if (res.ok) {
      setEditing(false)
      setDone(res.repended ? t('actions.savedRepend') : t('actions.saved'))
      router.refresh()
    } else {
      setError(res.error)
    }
  }

  async function cancel() {
    if (!confirm(t('actions.cancelConfirm'))) return
    setBusy(true)
    setError(null)
    const res = await cancelBooking(token)
    setBusy(false)
    if (res.ok) {
      setDone(t('actions.cancelled'))
      router.refresh()
    } else {
      setError(res.error)
    }
  }

  if (booking.status === 'cancelled' || booking.status === 'completed') return null

  return (
    <div className="mt-6 border-t border-ink-line pt-5">
      {done && (
        <p className="mb-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          {done}
        </p>
      )}
      {error && <p className="mb-3 text-sm text-red-300">{error}</p>}

      {!editing ? (
        <div className="space-y-2">
          {editable && (
            <button
              onClick={() => { setEditing(true); setDone(null) }}
              className="w-full rounded-xl border border-ink-line py-2.5 text-sm font-semibold text-ivory transition-all hover:border-amber/50 hover:text-amber-light"
            >
              {t('actions.modify')}
            </button>
          )}
          {cancellable ? (
            <button
              onClick={cancel}
              disabled={busy}
              className="w-full rounded-xl border border-red-500/30 py-2.5 text-sm font-semibold text-red-300 transition-all hover:bg-red-500/10 disabled:opacity-50"
            >
              {t('actions.cancel')}
            </button>
          ) : editable ? (
            <p className="text-center text-xs text-sand">{t('actions.contactToCancel')}</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="font-display text-lg text-ivory">{t('actions.modifyTitle')}</p>
          {booking.status !== 'requested' && (
            <p className="rounded-xl border border-amber/20 bg-amber/10 px-3 py-2 text-xs text-amber-light">
              {t('actions.rependWarning')}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={labelCls}>{t('actions.name')}</label>
              <input className={inputCls} value={form.guest_name} onChange={(e) => set('guest_name', e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className={labelCls}>{t('actions.phone')}</label>
              <input className={inputCls} value={form.guest_phone} onChange={(e) => set('guest_phone', e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>{t('actions.pickup')}</label>
            <input className={inputCls} value={form.pickup_location} onChange={(e) => set('pickup_location', e.target.value)} />
          </div>
          {!isTour && (
            <div>
              <label className={labelCls}>{t('actions.dropoff')}</label>
              <input className={inputCls} value={form.dropoff_location} onChange={(e) => set('dropoff_location', e.target.value)} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={labelCls}>{t('actions.dateTime')}</label>
              <DateTimePicker value={form.start_datetime} onChange={(v) => set('start_datetime', v)} min={minDt} />
            </div>
            <div>
              <label className={labelCls}>{t('actions.duration', { unit: unitLabel })}</label>
              <NumberStepper
                value={form.duration}
                onChange={(n) => set('duration', n)}
                min={0.5}
                step={isDay ? 1 : 0.5}
              />
            </div>
            <div>
              <label className={labelCls}>{t('actions.guests')}</label>
              <NumberStepper value={form.pax} onChange={(n) => set('pax', n)} min={1} />
            </div>
            <div>
              <label className={labelCls}>{t('actions.luggage')}</label>
              <NumberStepper value={form.luggage} onChange={(n) => set('luggage', n)} min={0} />
            </div>
          </div>
          <div>
            <label className={labelCls}>{t('actions.notes')}</label>
            <textarea className={`${inputCls} min-h-[64px]`} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="flex-1 rounded-xl border border-ink-line py-2.5 text-sm font-semibold text-ivory transition-all hover:border-amber/50 hover:text-amber-light"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={save}
              disabled={busy}
              className="flex-1 rounded-xl bg-amber py-2.5 text-sm font-semibold text-gold-ink transition-all hover:bg-amber-light disabled:opacity-60"
            >
              {busy ? t('actions.saving') : t('actions.saveChanges')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
