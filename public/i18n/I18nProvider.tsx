'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { translate, type Dict } from './t'

const Ctx = createContext<{ locale: string; dict: Dict }>({ locale: 'en', dict: {} })

/** Server passes the resolved locale + dictionary down so client components can translate. */
export function I18nProvider({
  locale,
  dict,
  children,
}: {
  locale: string
  dict: Dict
  children: ReactNode
}) {
  return <Ctx.Provider value={{ locale, dict }}>{children}</Ctx.Provider>
}

export function useT() {
  const { locale, dict } = useContext(Ctx)
  return {
    locale,
    t: (key: string, vars?: Record<string, string | number>) => translate(dict, key, vars),
  }
}
