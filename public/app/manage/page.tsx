import { GuestShell } from '@/components/GuestShell'
import { ManageForm } from '@/components/ManageForm'
import { getT } from '@/i18n/server'

export const metadata = {
  title: 'Manage your booking — Raito',
}

export default function ManagePage() {
  const { t } = getT()
  return (
    <GuestShell>
      <main className="mx-auto max-w-md px-6 pb-20">
        <div className="animate-rise rounded-3xl border border-ink-line bg-ink-soft p-7 shadow-[var(--card-shadow)]">
          <h1 className="font-display text-3xl font-light tracking-tight text-ivory">
            {t('manage.title')}
          </h1>
          <p className="mb-6 mt-2 text-sm leading-relaxed text-sand">{t('manage.subtitle')}</p>
          <ManageForm />
        </div>
      </main>
    </GuestShell>
  )
}
