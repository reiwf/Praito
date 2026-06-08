import { CalendarCheck, CalendarRange, Car, LayoutDashboard, Users, Wrench } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { NotificationBell } from '../NotificationBell'
import { LanguageToggle } from '../ui/LanguageToggle'
import { ThemeToggle } from '../ui/ThemeToggle'

const nav = [
  { to: '/', key: 'overview', icon: LayoutDashboard, end: true },
  { to: '/calendar', key: 'calendar', icon: CalendarRange, end: false },
  { to: '/bookings', key: 'bookings', icon: CalendarCheck, end: false },
  { to: '/drivers', key: 'drivers', icon: Users, end: false },
  { to: '/vehicles', key: 'vehicles', icon: Car, end: false },
  { to: '/services', key: 'services', icon: Wrench, end: false },
]

export function ConsoleLayout() {
  const { session, signOut } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 flex-col border-r border-line bg-surface px-4 py-6">
        <div className="flex items-center justify-between px-2 pb-6">
          <div className="flex items-baseline gap-1.5">
            <h1 className="font-display text-xl font-semibold tracking-tight text-fg">Raito</h1>
            <span className="text-xs tracking-[0.25em] text-accent/80">ライト</span>
          </div>
          <NotificationBell endpoint="/admin/notifications" align="left" onOpenBooking={() => navigate('/bookings')} />
        </div>
        <nav className="flex-1 space-y-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  isActive ? 'bg-accent/15 text-accent-strong' : 'text-muted hover:bg-surface2'
                }`
              }
            >
              <n.icon className="h-5 w-5" strokeWidth={1.5} />
              {t(`nav.${n.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate px-2 text-xs text-faint">{session?.user.email}</p>
            <div className="flex items-center gap-1.5">
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full rounded-xl px-3 py-2 text-left text-sm text-muted transition-all hover:bg-surface2"
          >
            {t('common.signOut')}
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-bg">
        <Outlet />
      </main>
    </div>
  )
}
