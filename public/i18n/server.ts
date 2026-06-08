import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE, type Locale } from './config'
import { translate, type Dict } from './t'
import en from './dictionaries/en.json'
import ja from './dictionaries/ja.json'

const DICTS: Record<Locale, Dict> = { en, ja }

/** Current locale from the cookie (server components only). */
export function getLocale(): Locale {
  const c = cookies().get(LOCALE_COOKIE)?.value as Locale | undefined
  return c && LOCALES.includes(c) ? c : DEFAULT_LOCALE
}

export function getDict(locale: Locale): Dict {
  return DICTS[locale]
}

/** Server-side translator: `const { t } = getT()`. */
export function getT() {
  const locale = getLocale()
  const dict = DICTS[locale]
  return {
    locale,
    dict,
    t: (key: string, vars?: Record<string, string | number>) => translate(dict, key, vars),
  }
}
