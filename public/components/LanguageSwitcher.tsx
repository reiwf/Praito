'use client'

import { useRouter } from 'next/navigation'
import { LANGS, LOCALE_COOKIE } from '@/i18n/config'
import { useT } from '@/i18n/I18nProvider'

export function LanguageSwitcher() {
  const router = useRouter()
  const { locale } = useT()

  function change(code: string) {
    document.cookie = `${LOCALE_COOKIE}=${code};path=/;max-age=31536000`
    router.refresh()
  }

  return (
    <select
      value={locale}
      onChange={(e) => change(e.target.value)}
      aria-label="Language"
      className="rounded-lg border border-ink-line bg-ink px-2 py-1 text-xs text-sand transition-colors focus:border-amber/60 focus:outline-none"
    >
      {LANGS.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  )
}
