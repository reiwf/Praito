import type { ItineraryStop, Service } from '@raito/shared'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { Label, NumberField, SelectField, TextArea, TextField, Toggle } from '../../components/ui/Field'
import { useCrud } from '../../hooks/useCrud'

type FormState = {
  slug: string
  title: string
  summary: string
  description: string
  service_type: string
  pricing_unit: string
  base_price: string
  currency: string
  min_duration: string
  max_pax: string
  region: string
  cover_image: string
  gallery: string[]
  itinerary: ItineraryStop[]
  is_published: boolean
  sort_order: string
}

const empty: FormState = {
  slug: '', title: '', summary: '', description: '', service_type: 'hourly', pricing_unit: 'per_hour',
  base_price: '0', currency: 'JPY', min_duration: '1', max_pax: '4', region: '', cover_image: '',
  gallery: [], itinerary: [], is_published: false, sort_order: '0',
}

const stopInput =
  'rounded-lg border border-line bg-surface2 px-2 py-1.5 text-sm text-fg placeholder:text-faint focus:outline-none focus:ring-1 focus:ring-accent'

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function ServicesPage() {
  const { items, loading, error, create, update, remove } = useCrud<Service>('services')
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState<FormState>(empty)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const serviceTypes = [
    { value: 'hourly', label: t('services.typeHourly') },
    { value: 'tour', label: t('services.typeTour') },
  ]
  const pricingUnits = [
    { value: 'per_hour', label: t('services.unitPerHour') },
    { value: 'per_day', label: t('services.unitPerDay') },
    { value: 'fixed', label: t('services.unitFixed') },
  ]

  function openCreate() {
    setEditing(null)
    setForm(empty)
    setFormError(null)
    setOpen(true)
  }

  function openEdit(s: Service) {
    setEditing(s)
    setForm({
      slug: s.slug, title: s.title, summary: s.summary ?? '', description: s.description ?? '',
      service_type: s.service_type, pricing_unit: s.pricing_unit, base_price: String(s.base_price),
      currency: s.currency, min_duration: String(s.min_duration), max_pax: String(s.max_pax),
      region: s.region ?? '', cover_image: s.cover_image ?? '', gallery: s.gallery ?? [],
      itinerary: s.itinerary ?? [], is_published: s.is_published, sort_order: String(s.sort_order),
    })
    setFormError(null)
    setOpen(true)
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function setStop(idx: number, patch: Partial<ItineraryStop>) {
    setForm((f) => ({
      ...f,
      itinerary: f.itinerary.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }))
  }

  async function save() {
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        slug: form.slug || slugify(form.title),
        title: form.title,
        summary: form.summary || null,
        description: form.description || null,
        service_type: form.service_type,
        pricing_unit: form.pricing_unit,
        base_price: Number(form.base_price),
        currency: form.currency,
        min_duration: Number(form.min_duration),
        max_pax: Number(form.max_pax),
        region: form.region || null,
        cover_image: form.cover_image || null,
        gallery: form.gallery,
        itinerary: form.service_type === 'tour' && form.itinerary.length ? form.itinerary : null,
        is_published: form.is_published,
        sort_order: Number(form.sort_order),
      }
      if (editing) await update(editing.id, payload)
      else await create(payload)
      setOpen(false)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!editing) return
    if (!confirm(t('services.deleteConfirm', { title: editing.title }))) return
    await remove(editing.id)
    setOpen(false)
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{t('services.title')}</h1>
          <p className="text-sm text-muted">{t('services.subtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> {t('services.add')}
        </Button>
      </header>

      {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
      {loading ? (
        <p className="text-sm text-faint">{t('common.loading')}</p>
      ) : (
        <div className="space-y-3">
          {items.map((s) => (
            <button
              key={s.id}
              onClick={() => openEdit(s)}
              className="flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition-all hover:border-accent/40 hover:shadow-md"
            >
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-surface2">
                {s.cover_image && <img src={s.cover_image} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-fg">{s.title}</p>
                <p className="truncate text-xs text-muted">{s.summary}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-fg">
                  {s.currency} {Number(s.base_price).toLocaleString()}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${
                    s.is_published ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-surface2 text-muted'
                  }`}
                >
                  {s.is_published ? t('services.publishedTag') : t('services.draftTag')}
                </span>
              </div>
            </button>
          ))}
          {items.length === 0 && <p className="text-sm text-faint">{t('services.none')}</p>}
        </div>
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? t('services.edit') : t('services.add')}
        footer={
          <>
            {editing && (
              <Button variant="danger" onClick={onDelete} className="mr-auto">
                {t('common.delete')}
              </Button>
            )}
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={save} disabled={saving || !form.title}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </>
        }
      >
        <TextField
          label={t('services.name')}
          value={form.title}
          onChange={(e) => {
            const title = e.target.value
            setForm((f) => ({ ...f, title, slug: editing ? f.slug : slugify(title) }))
          }}
        />
        <TextField label={t('services.slug')} value={form.slug} onChange={(e) => set('slug', e.target.value)} />
        <TextField label={t('services.summary')} value={form.summary} onChange={(e) => set('summary', e.target.value)} />
        <TextArea label={t('services.description')} value={form.description} onChange={(e) => set('description', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <SelectField label={t('services.type')} value={form.service_type} onChange={(e) => set('service_type', e.target.value)} options={serviceTypes} />
          <SelectField label={t('services.pricingUnit')} value={form.pricing_unit} onChange={(e) => set('pricing_unit', e.target.value)} options={pricingUnits} />
          <NumberField label={t('services.basePrice')} value={form.base_price} onChange={(e) => set('base_price', e.target.value)} />
          <TextField label={t('services.currency')} value={form.currency} onChange={(e) => set('currency', e.target.value)} />
          <NumberField label={t('services.minDuration')} value={form.min_duration} onChange={(e) => set('min_duration', e.target.value)} />
          <NumberField label={t('services.maxPax')} value={form.max_pax} onChange={(e) => set('max_pax', e.target.value)} />
        </div>
        <TextField label={t('services.region')} value={form.region} onChange={(e) => set('region', e.target.value)} />
        <NumberField label={t('services.sortOrder')} value={form.sort_order} onChange={(e) => set('sort_order', e.target.value)} />
        <ImageUploader label={t('services.coverImage')} folder="services" value={form.cover_image ? [form.cover_image] : []} onChange={(p) => set('cover_image', p[0] ?? '')} />
        <ImageUploader label={t('services.gallery')} folder="services" value={form.gallery} onChange={(g) => set('gallery', g)} multiple />

        {form.service_type === 'tour' && (
          <div className="space-y-2">
            <Label>{t('services.itinerary')}</Label>
            {form.itinerary.map((stop, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-line bg-surface2 p-3">
                <div className="flex gap-2">
                  <input
                    className={`w-24 ${stopInput}`}
                    placeholder="08:00"
                    value={stop.time}
                    onChange={(e) => setStop(i, { time: e.target.value })}
                  />
                  <input
                    className={`flex-1 ${stopInput}`}
                    placeholder={t('services.name')}
                    value={stop.title}
                    onChange={(e) => setStop(i, { title: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => set('itinerary', form.itinerary.filter((_, idx) => idx !== i))}
                    className="rounded-lg p-2 text-faint hover:bg-line hover:text-fg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  className={`w-full ${stopInput}`}
                  placeholder={t('services.description')}
                  value={stop.description ?? ''}
                  onChange={(e) => setStop(i, { description: e.target.value })}
                />
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() => set('itinerary', [...form.itinerary, { time: '', title: '', description: '' }])}
            >
              <Plus className="h-4 w-4" /> {t('services.addStop')}
            </Button>
          </div>
        )}

        <Toggle label={t('services.published')} checked={form.is_published} onChange={(v) => set('is_published', v)} />
        {formError && <p className="text-sm text-rose-600 dark:text-rose-300">{formError}</p>}
      </Drawer>
    </div>
  )
}
