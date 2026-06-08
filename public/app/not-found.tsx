import { GuestShell } from '@/components/GuestShell'
import Link from 'next/link'

export default function NotFound() {
  return (
    <GuestShell>
      <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
        <p className="font-display text-7xl italic text-amber/40">404</p>
        <h1 className="mt-4 font-display text-3xl font-light tracking-tight text-ivory">
          This road leads nowhere
        </h1>
        <p className="mt-3 leading-relaxed text-sand">
          The page you&apos;re looking for doesn&apos;t exist, or your booking link may have expired.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-amber px-7 py-3 text-sm font-semibold text-gold-ink transition-all hover:bg-amber-light hover:shadow-[0_0_40px_-8px_rgba(232,168,82,0.7)]"
        >
          Back to Raito
        </Link>
      </main>
    </GuestShell>
  )
}
