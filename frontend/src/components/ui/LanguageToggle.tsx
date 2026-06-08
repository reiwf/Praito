import { useTranslation } from 'react-i18next'
import { LANGS } from '../../i18n'

/** Language switcher. Add a language in i18n.ts (LANGS + resources) and it shows up here. */
export function LanguageToggle() {
  const { i18n } = useTranslation()
  return (
    <select
      value={i18n.resolvedLanguage}
      onChange={(e) => void i18n.changeLanguage(e.target.value)}
      aria-label="Language"
      className="rounded-lg border border-line bg-surface px-2 py-1 text-xs text-muted transition-colors focus:outline-none focus:ring-1 focus:ring-accent"
    >
      {LANGS.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  )
}
