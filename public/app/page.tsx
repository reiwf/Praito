import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { getServices } from '@/lib/api'
import { getT } from '@/i18n/server'
import type { Service } from '@raito/shared'
import Link from 'next/link'

export default async function Home() {
  const services = await getServices()
  const { t } = getT()

  const priceLabel = (unit: string) =>
    unit === 'per_hour' ? t('service.perHour') : unit === 'per_day' ? t('service.perDay') : ''
  const typeLabel = (type: string) => (type === 'tour' ? t('service.typeTour') : t('service.typeHourly'))

  const steps = [
    { n: '01', title: t('home.step1Title'), body: t('home.step1Body') },
    { n: '02', title: t('home.step2Title'), body: t('home.step2Body') },
    { n: '03', title: t('home.step3Title'), body: t('home.step3Body') },
  ]

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink font-body text-ivory antialiased">
      {/* ── Atmosphere: golden-hour light rising from the horizon ── */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="atmo-hero absolute -bottom-1/3 left-1/2 h-[80vh] w-[120vw] -translate-x-1/2 animate-glow rounded-[100%]" />
        <div className="atmo-soft absolute -top-40 right-[-10%] h-[50vh] w-[50vw] rounded-full" />
      </div>

      {/* ── Top bar ── */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-7">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-semibold tracking-tight text-ivory">Raito</span>
          <span className="text-xs tracking-[0.3em] text-amber/80">ライト</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/manage" className="text-sm font-medium text-sand transition-colors hover:text-amber-light">
            {t('shell.manageBooking')}
          </Link>
          <span className="hidden rounded-full border border-ink-line px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-sand sm:inline">
            {t('shell.privateTravel')}
          </span>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10 sm:pt-16">
        <p className="animate-rise text-xs uppercase tracking-[0.35em] text-amber" style={{ animationDelay: '0.05s' }}>
          {t('home.heroKicker')}
        </p>
        <h1
          className="animate-rise mt-6 max-w-3xl font-display text-5xl font-light leading-[1.04] tracking-tight text-ivory sm:text-6xl lg:text-7xl"
          style={{ animationDelay: '0.12s' }}
        >
          {t('home.heroLine1')}
          <br />
          {t('home.heroLine2Pre')}<span className="italic text-amber-light">{t('home.heroLine2Em')}</span>
        </h1>
        <p
          className="animate-rise mt-7 max-w-xl text-lg leading-relaxed text-ivory-dim"
          style={{ animationDelay: '0.22s' }}
        >
          {t('home.heroBody')}
        </p>

        <div className="animate-rise mt-10 flex flex-wrap items-center gap-4" style={{ animationDelay: '0.32s' }}>
          <a
            href="#services"
            className="group inline-flex items-center gap-2 rounded-full bg-amber px-7 py-3.5 text-sm font-semibold text-gold-ink transition-all hover:bg-amber-light hover:shadow-[0_0_40px_-8px_rgba(232,168,82,0.7)]"
          >
            {t('home.exploreServices')}
            <span className="transition-transform group-hover:translate-y-0.5">↓</span>
          </a>
          <a
            href="#how"
            className="inline-flex items-center gap-2 rounded-full border border-ink-line px-7 py-3.5 text-sm font-medium text-ivory transition-colors hover:border-amber/50 hover:text-amber-light"
          >
            {t('home.howItWorks')}
          </a>
        </div>

        <div
          className="animate-rise mt-14 flex flex-wrap gap-x-10 gap-y-3 border-t border-ink-line pt-7 text-sm text-sand"
          style={{ animationDelay: '0.42s' }}
        >
          <span>{t('home.badge1')}</span>
          <span className="text-sand/40">·</span>
          <span>{t('home.badge2')}</span>
          <span className="text-sand/40">·</span>
          <span>{t('home.badge3')}</span>
        </div>
      </section>

      {/* ── Services ── */}
      <section id="services" className="mx-auto max-w-6xl scroll-mt-10 px-6 py-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-amber">{t('home.servicesKicker')}</p>
            <h2 className="mt-3 font-display text-4xl font-light tracking-tight text-ivory">
              {t('home.servicesTitle')}
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-sand">{t('home.servicesIntro')}</p>
        </div>

        {services.length === 0 ? (
          <div className="grain relative overflow-hidden rounded-3xl border border-dashed border-ink-line bg-ink-soft p-14 text-center">
            <p className="font-display text-2xl italic text-ivory-dim">{t('home.servicesEmpty')}</p>
            <p className="mt-3 text-sm text-sand">{t('home.servicesEmptyHint')}</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {services.map((s: Service, i: number) => (
              <Link
                key={s.id}
                href={`/services/${s.slug}`}
                className="group animate-rise relative flex flex-col overflow-hidden rounded-3xl border border-ink-line bg-ink-soft transition-all duration-500 hover:-translate-y-1 hover:border-amber/40 hover:shadow-[var(--card-shadow)]"
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  {s.cover_image ? (
                    <img
                      src={s.cover_image}
                      alt={s.title}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="grain tile-fallback relative h-full w-full">
                      <span className="absolute bottom-5 left-6 font-display text-5xl italic text-amber/40">
                        {s.title.charAt(0)}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
                  <span className="absolute left-5 top-5 rounded-full bg-ink/70 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-amber-light backdrop-blur">
                    {typeLabel(s.service_type)}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-2xl font-normal leading-snug tracking-tight text-ivory transition-colors group-hover:text-amber-light">
                    {s.title}
                  </h3>
                  {s.summary && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-sand">{s.summary}</p>
                  )}

                  <div className="mt-6 flex items-end justify-between border-t border-ink-line pt-5">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-2xl text-ivory">
                          {s.currency} {Number(s.base_price).toLocaleString()}
                        </span>
                        <span className="text-xs text-sand">{priceLabel(s.pricing_unit)}</span>
                      </div>
                      <p className="mt-1 text-xs text-sand">
                        {s.region ? `${s.region} · ` : ''}
                        {t('home.upToGuests', { n: s.max_pax })}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-amber transition-all group-hover:gap-2">
                      {t('home.request')}
                      <span className="transition-transform group-hover:translate-x-0.5">→</span>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ── How it works ── */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-10 px-6 py-16">
        <p className="text-xs uppercase tracking-[0.35em] text-amber">{t('home.howKicker')}</p>
        <h2 className="mt-3 max-w-2xl font-display text-4xl font-light tracking-tight text-ivory">
          {t('home.howTitle')}
        </h2>

        <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-ink-line bg-ink-line sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.n} className="bg-ink-soft p-8">
              <span className="font-display text-3xl italic text-amber/60">{step.n}</span>
              <h3 className="mt-4 font-display text-xl text-ivory">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-sand">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="mx-auto mt-10 max-w-6xl border-t border-ink-line px-6 py-12">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-xl font-semibold tracking-tight text-ivory">Raito</span>
            <span className="text-[11px] tracking-[0.3em] text-amber/70">ライト</span>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-sand">{t('home.footerNote')}</p>
        </div>
        <p className="mt-8 text-xs text-sand/70">{t('home.footerRights', { year: new Date().getFullYear() })}</p>
      </footer>
    </div>
  )
}
