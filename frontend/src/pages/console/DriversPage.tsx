import type { Driver, Vehicle } from '@raito/shared'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { Drawer } from '../../components/ui/Drawer'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { SelectField, TextArea, TextField } from '../../components/ui/Field'
import { useCrud } from '../../hooks/useCrud'
import { api } from '../../lib/api'

type FormState = {
  full_name: string
  email: string
  phone: string
  license_no: string
  languages: string
  bio: string
  status: string
  default_vehicle_id: string
  photo_url: string
}

const empty: FormState = {
  full_name: '', email: '', phone: '', license_no: '', languages: '', bio: '',
  status: 'active', default_vehicle_id: '', photo_url: '',
}

export function DriversPage() {
  const { items, loading, error, create, update, remove, reload } = useCrud<Driver>('drivers')
  const { items: vehicles } = useCrud<Vehicle>('vehicles')
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Driver | null>(null)
  const [form, setForm] = useState<FormState>(empty)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const [invite, setInvite] = useState<{ email: string; password: string } | null>(null)

  const statusLabel = (s: string) => t(`drivers.status${s.charAt(0).toUpperCase()}${s.slice(1)}`)
  const vehicleOptions = [
    { value: '', label: t('common.none') },
    ...vehicles.map((v) => ({ value: v.id, label: v.label })),
  ]
  const statusOptions = ['active', 'pending', 'inactive'].map((v) => ({ value: v, label: statusLabel(v) }))

  function openCreate() {
    setEditing(null)
    setForm(empty)
    setFormError(null)
    setInvite(null)
    setOpen(true)
  }

  function openEdit(d: Driver) {
    setEditing(d)
    setForm({
      full_name: d.full_name, email: d.email ?? '', phone: d.phone ?? '',
      license_no: d.license_no ?? '', languages: (d.languages ?? []).join(', '),
      bio: d.bio ?? '', status: d.status, default_vehicle_id: d.default_vehicle_id ?? '',
      photo_url: d.photo_url ?? '',
    })
    setFormError(null)
    setInvite(null)
    setOpen(true)
  }

  async function sendInvite() {
    if (!editing) return
    setInviting(true)
    setFormError(null)
    try {
      const res = await api<{ data: { email: string; password: string } }>(
        `/admin/drivers/${editing.id}/invite`,
        { method: 'POST' },
      )
      setInvite(res.data)
      await reload()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Invite failed')
    } finally {
      setInviting(false)
    }
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function save() {
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email || null,
        phone: form.phone || null,
        license_no: form.license_no || null,
        languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean),
        bio: form.bio || null,
        status: form.status,
        default_vehicle_id: form.default_vehicle_id || null,
        photo_url: form.photo_url || null,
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
    if (!confirm(t('drivers.deleteConfirm', { name: editing.full_name }))) return
    await remove(editing.id)
    setOpen(false)
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{t('drivers.title')}</h1>
          <p className="text-sm text-muted">{t('drivers.subtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> {t('drivers.add')}
        </Button>
      </header>

      {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
      {loading ? (
        <p className="text-sm text-faint">{t('common.loading')}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((d) => (
            <button
              key={d.id}
              onClick={() => openEdit(d)}
              className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition-all hover:border-accent/40 hover:shadow-md"
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-surface2">
                {d.photo_url && <img src={d.photo_url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-fg">{d.full_name}</p>
                <p className="truncate text-xs text-muted">
                  {(d.languages ?? []).join(', ') || t('drivers.noLanguages')}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${
                    d.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : d.status === 'pending'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-surface2 text-muted'
                  }`}
                >
                  {statusLabel(d.status)}
                </span>
              </div>
            </button>
          ))}
          {items.length === 0 && <p className="text-sm text-faint">{t('drivers.none')}</p>}
        </div>
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? t('drivers.edit') : t('drivers.create')}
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
            <Button onClick={save} disabled={saving || !form.full_name}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </>
        }
      >
        <TextField label={t('drivers.fullName')} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label={t('drivers.email')} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          <TextField label={t('drivers.phone')} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <TextField label={t('drivers.license')} value={form.license_no} onChange={(e) => set('license_no', e.target.value)} />
        <TextField label={t('drivers.languages')} value={form.languages} onChange={(e) => set('languages', e.target.value)} placeholder="ja, en" />
        <SelectField label={t('drivers.defaultVehicle')} value={form.default_vehicle_id} onChange={(e) => set('default_vehicle_id', e.target.value)} options={vehicleOptions} />
        <SelectField label={t('drivers.status')} value={form.status} onChange={(e) => set('status', e.target.value)} options={statusOptions} />
        <ImageUploader label={t('drivers.photo')} folder="drivers" value={form.photo_url ? [form.photo_url] : []} onChange={(p) => set('photo_url', p[0] ?? '')} />
        <TextArea label={t('drivers.bio')} value={form.bio} onChange={(e) => set('bio', e.target.value)} />

        {editing && (
          <div className="rounded-xl border border-line bg-surface2 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-faint">
              {t('drivers.appAccess')}
            </p>
            {invite ? (
              <div className="text-sm text-fg">
                <p className="font-medium text-emerald-600 dark:text-emerald-300">{t('drivers.loginCreated')}</p>
                <p className="mt-1">{t('drivers.email')}: <span className="font-mono">{invite.email}</span></p>
                <p>{t('drivers.tempPassword')}: <span className="font-mono">{invite.password}</span></p>
                <p className="mt-1 text-xs text-faint">{t('drivers.shareHint')}</p>
              </div>
            ) : editing.profile_id ? (
              <p className="text-sm text-emerald-600 dark:text-emerald-300">{t('drivers.hasLogin')}</p>
            ) : editing.email ? (
              <Button type="button" variant="secondary" onClick={sendInvite} disabled={inviting}>
                {inviting ? t('drivers.creating') : t('drivers.invite')}
              </Button>
            ) : (
              <p className="text-xs text-faint">{t('drivers.addEmailFirst')}</p>
            )}
          </div>
        )}

        {formError && <p className="text-sm text-rose-600 dark:text-rose-300">{formError}</p>}
      </Drawer>
    </div>
  )
}
