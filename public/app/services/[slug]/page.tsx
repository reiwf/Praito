import { BookingForm } from '@/components/BookingForm'
import { GuestShell } from '@/components/GuestShell'
import { getService } from '@/lib/api'
import { getT } from '@/i18n/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export default async function ServicePage({ params }: { params: { slug: string } }) {
  const service = await getService(params.slug)
  if (!service) notFound()
  const { t } = getT()

  const isTour = service.service_type === 'tour'
  const priceLabel =
    service.pricing_unit === 'per_hour'
      ? t('service.perHour')
      : service.pricing_unit === 'per_day'
        ? t('service.perDay')
        : ''
  const minText =
    service.pricing_unit === 'per_day'
      ? t('service.minDays', { n: service.min_duration })
      : t('service.minHours', { n: service.min_duration })

  return (
    <GuestShell>
      <main className="mx-auto max-w-5xl px-6 pb-20">
        <Link href="/" className="text-sm text-sand transition-colors hover:text-amber-light">
          {t('common.allServices')}
        </Link>

        <div className="mt-6 grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-12">
          {/* Left: details */}
          <div className="animate-rise">
            {service.cover_image ? (
              <img
                src={service.cover_image}
                alt={service.title}
                className="mb-6 aspect-[16/10] w-full rounded-3xl border border-ink-line object-cover"
              />
            ) : (
              <div className="grain tile-fallback relative mb-6 aspect-[16/10] w-full overflow-hidden rounded-3xl border border-ink-line">
                <span className="absolute bottom-6 left-7 font-display text-6xl italic text-amber/40">
                  {service.title.charAt(0)}
                </span>
              </div>
            )}

            <span className="inline-block rounded-full bg-amber/15 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-amber-light">
              {isTour ? t('service.typeTour') : t('service.typeHourly')}
            </span>
            <h1 className="mt-4 font-display text-4xl font-light tracking-tight text-ivory">
              {service.title}
            </h1>
            {service.summary && <p className="mt-2 leading-relaxed text-ivory-dim">{service.summary}</p>}

            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="font-display text-3xl text-amber-light">
                {service.currency} {Number(service.base_price).toLocaleString()}
              </span>
              <span className="text-sm text-sand">{priceLabel}</span>
            </div>
            <p className="mt-2 text-xs text-sand">
              {service.region ? `${service.region} · ` : ''}
              {t('service.upToGuests', { n: service.max_pax })} · {minText}
            </p>

            {service.description && (
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-ivory-dim">
                {service.description}
              </p>
            )}

            {service.itinerary && service.itinerary.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.25em] text-amber">
                  {t('service.itinerary')}
                </h2>
                <ol className="space-y-4 border-l border-ink-line pl-5">
                  {service.itinerary.map((stop, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[23px] top-1.5 h-2.5 w-2.5 rounded-full bg-amber ring-4 ring-amber/15" />
                      <p className="font-display text-sm italic text-amber-light">{stop.time}</p>
                      <p className="text-sm font-medium text-ivory">{stop.title}</p>
                      {stop.description && <p className="text-sm text-sand">{stop.description}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* Right: booking form */}
          <div className="md:sticky md:top-8 md:self-start">
            <div
              className="animate-rise rounded-3xl border border-ink-line bg-ink-soft p-6 shadow-[var(--card-shadow)]"
              style={{ animationDelay: '0.1s' }}
            >
              <h2 className="mb-1 font-display text-2xl text-ivory">{t('service.requestThis')}</h2>
              <p className="mb-5 text-sm text-sand">{t('service.requestSub')}</p>
              <BookingForm service={service} />
            </div>
          </div>
        </div>
      </main>
    </GuestShell>
  )
}
