import type { Vehicle } from '@raito/shared'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { NumberField, SelectField, TextArea, TextField } from '../../components/ui/Field'
import { useCrud } from '../../hooks/useCrud'

type FormState = {
  label: string
  vehicle_type: string
  make: string
  model: string
  year: string
  plate: string
  color: string
  capacity_pax: string
  capacity_luggage: string
  status: string
  notes: string
  photos: string[]
}

const empty: FormState = {
  label: '', vehicle_type: 'sedan', make: '', model: '', year: '', plate: '', color: '',
  capacity_pax: '4', capacity_luggage: '2', status: 'active', notes: '', photos: [],
}

export function VehiclesPage() {
  const { items, loading, error, create, update, remove } = useCrud<Vehicle>('vehicles')
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [form, setForm] = useState<FormState>(empty)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const typeLabel = (v: string) => t(`vehicles.type${v.charAt(0).toUpperCase()}${v.slice(1)}`)
  const statusLabel = (s: string) => t(`vehicles.status${s.charAt(0).toUpperCase()}${s.slice(1)}`)
  const typeOptions = ['sedan', 'suv', 'van', 'minibus', 'luxury'].map((v) => ({ value: v, label: typeLabel(v) }))
  const statusOptions = ['active', 'inactive'].map((v) => ({ value: v, label: statusLabel(v) }))

  function openCreate() {
    setEditing(null)
    setForm(empty)
    setFormError(null)
    setOpen(true)
  }

  function openEdit(v: Vehicle) {
    setEditing(v)
    setForm({
      label: v.label, vehicle_type: v.vehicle_type, make: v.make ?? '', model: v.model ?? '',
      year: v.year?.toString() ?? '', plate: v.plate ?? '', color: v.color ?? '',
      capacity_pax: String(v.capacity_pax), capacity_luggage: String(v.capacity_luggage),
      status: v.status, notes: v.notes ?? '', photos: v.photos ?? [],
    })
    setFormError(null)
    setOpen(true)
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function save() {
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        label: form.label,
        vehicle_type: form.vehicle_type,
        make: form.make || null,
        model: form.model || null,
        year: form.year ? Number(form.year) : null,
        plate: form.plate || null,
        color: form.color || null,
        capacity_pax: Number(form.capacity_pax),
        capacity_luggage: Number(form.capacity_luggage),
        status: form.status,
        notes: form.notes || null,
        photos: form.photos,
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
    if (!confirm(t('vehicles.deleteConfirm', { label: editing.label }))) return
    await remove(editing.id)
    setOpen(false)
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{t('vehicles.title')}</h1>
          <p className="text-sm text-muted">{t('vehicles.subtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> {t('vehicles.add')}
        </Button>
      </header>

      {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
      {loading ? (
        <p className="text-sm text-faint">{t('common.loading')}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((v) => (
            <button
              key={v.id}
              onClick={() => openEdit(v)}
              className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition-all hover:border-accent/40 hover:shadow-md"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface2">
                {v.photos?.[0] && <img src={v.photos[0]} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-fg">{v.label}</p>
                <p className="text-xs text-muted">
                  {t('vehicles.summary', { type: typeLabel(v.vehicle_type), pax: v.capacity_pax, luggage: v.capacity_luggage })}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${
                    v.status === 'active' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-surface2 text-muted'
                  }`}
                >
                  {statusLabel(v.status)}
                </span>
              </div>
            </button>
          ))}
          {items.length === 0 && <p className="text-sm text-faint">{t('vehicles.none')}</p>}
        </div>
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? t('vehicles.edit') : t('vehicles.add')}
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
            <Button onClick={save} disabled={saving || !form.label}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </>
        }
      >
        <TextField label={t('vehicles.label')} value={form.label} onChange={(e) => set('label', e.target.value)} placeholder="Toyota Alphard — Black" />
        <SelectField label={t('vehicles.type')} value={form.vehicle_type} onChange={(e) => set('vehicle_type', e.target.value)} options={typeOptions} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label={t('vehicles.make')} value={form.make} onChange={(e) => set('make', e.target.value)} />
          <TextField label={t('vehicles.model')} value={form.model} onChange={(e) => set('model', e.target.value)} />
          <TextField label={t('vehicles.year')} value={form.year} onChange={(e) => set('year', e.target.value)} />
          <TextField label={t('vehicles.color')} value={form.color} onChange={(e) => set('color', e.target.value)} />
          <NumberField label={t('vehicles.paxCapacity')} value={form.capacity_pax} onChange={(e) => set('capacity_pax', e.target.value)} />
          <NumberField label={t('vehicles.luggageCapacity')} value={form.capacity_luggage} onChange={(e) => set('capacity_luggage', e.target.value)} />
        </div>
        <TextField label={t('vehicles.plate')} value={form.plate} onChange={(e) => set('plate', e.target.value)} />
        <SelectField label={t('vehicles.status')} value={form.status} onChange={(e) => set('status', e.target.value)} options={statusOptions} />
        <ImageUploader label={t('vehicles.photos')} folder="vehicles" value={form.photos} onChange={(p) => set('photos', p)} multiple />
        <TextArea label={t('vehicles.notes')} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        {formError && <p className="text-sm text-rose-600 dark:text-rose-300">{formError}</p>}
      </Drawer>
    </div>
  )
}
