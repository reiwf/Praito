import type { Driver, Service, Vehicle } from '@raito/shared'
import { Car, Users, Wrench } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCrud } from '../../hooks/useCrud'

export function ConsoleHome() {
  const { items: vehicles } = useCrud<Vehicle>('vehicles')
  const { items: drivers } = useCrud<Driver>('drivers')
  const { items: services } = useCrud<Service>('services')
  const { t } = useTranslation()

  const stats = [
    { to: '/drivers', icon: Users, label: t('nav.drivers'), value: drivers.length, sub: t('overview.driversActive', { count: drivers.filter((d) => d.status === 'active').length }) },
    { to: '/vehicles', icon: Car, label: t('nav.vehicles'), value: vehicles.length, sub: t('overview.vehiclesActive', { count: vehicles.filter((v) => v.status === 'active').length }) },
    { to: '/services', icon: Wrench, label: t('nav.services'), value: services.length, sub: t('overview.servicesPublished', { count: services.filter((s) => s.is_published).length }) },
  ]

  return (
    <div className="mx-auto max-w-5xl px-8 py-10">
      <header className="mb-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">{t('overview.title')}</h1>
        <p className="text-sm text-muted">{t('overview.subtitle')}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="rounded-2xl border border-line bg-surface p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
          >
            <s.icon className="mb-3 h-6 w-6 text-accent" strokeWidth={1.5} />
            <p className="font-display text-3xl font-semibold text-fg">{s.value}</p>
            <p className="text-sm font-medium text-fg">{s.label}</p>
            <p className="text-xs text-faint">{s.sub}</p>
          </Link>
        ))}
      </div>

      <Link
        to="/bookings"
        className="mt-6 block rounded-2xl border border-line bg-surface p-6 text-sm text-muted shadow-sm transition-all hover:border-accent/40 hover:shadow-md"
      >
        {t('overview.goToBookings')}
      </Link>
    </div>
  )
}
