import type { Metadata } from 'next'
import { Fraunces, Hanken_Grotesk } from 'next/font/google'
import { I18nProvider } from '@/i18n/I18nProvider'
import { getDict, getLocale } from '@/i18n/server'
import './globals.css'

const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  display: 'swap',
})

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Raito — Private Driver & Vehicle',
  description: 'Book your own private driver and vehicle. Hourly hire and full-day tours.',
}

// Runs before paint to set the theme class, avoiding a flash of the wrong theme.
const themeInit = `(function(){try{var k='raito-theme';var s=localStorage.getItem(k);var dark=s?s==='dark':!window.matchMedia('(prefers-color-scheme: light)').matches;document.documentElement.classList.toggle('light',!dark);}catch(e){}})();`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale()
  const dict = getDict(locale)
  return (
    <html lang={locale} className={`${fraunces.variable} ${hanken.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <I18nProvider locale={locale} dict={dict}>
          {children}
        </I18nProvider>
      </body>
    </html>
  )
}
