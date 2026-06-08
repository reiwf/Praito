import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { getT } from '@/i18n/server'
import Link from 'next/link'
import type { ReactNode } from 'react'

/** Shared "Golden Hour" frame for guest pages: background, ambient glow, top bar. */
export function GuestShell({ children }: { children: ReactNode }) {
  const { t } = getT()
  return (
    <div className="relative min-h-screen overflow-hidden bg-ink font-body text-ivory antialiased">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="atmo-soft absolute -top-48 left-1/2 h-[55vh] w-[120vw] -translate-x-1/2 animate-glow rounded-[100%]" />
      </div>

      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-7">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-semibold tracking-tight text-ivory">Raito</span>
          <span className="text-xs tracking-[0.3em] text-amber/80">ライト</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/manage"
            className="text-sm font-medium text-sand transition-colors hover:text-amber-light"
          >
            {t('shell.manageBooking')}
          </Link>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      {children}
    </div>
  )
}
