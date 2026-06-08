// The whole operation runs on Japan time. Japan has no DST, so JST is a fixed
// UTC+09:00 — admin/console and driver views render and reason in JST regardless
// of the operator's device timezone, so they always match the guest.

const JST_OFFSET_MS = 9 * 60 * 60 * 1000
const MS_DAY = 24 * 60 * 60 * 1000

/** Absolute instant of 00:00 JST for the JST calendar day containing `d`. */
export function jstStartOfDay(d: Date): Date {
  const shifted = new Date(d.getTime() + JST_OFFSET_MS)
  shifted.setUTCHours(0, 0, 0, 0)
  return new Date(shifted.getTime() - JST_OFFSET_MS)
}

/** Add whole days in absolute time (safe from a JST-midnight instant — no DST in Japan). */
export function jstAddDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * MS_DAY)
}

/** Date label in JST, e.g. jstDateLabel(d, { weekday: 'short', day: 'numeric' }). */
export function jstDateLabel(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return d.toLocaleDateString('en-GB', { timeZone: 'Asia/Tokyo', ...opts })
}

/** Time-of-day in JST, e.g. "08:00". */
export function jstTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Full date + time in JST with a "JST" suffix, e.g. "3 Jun 2026, 08:00 JST". */
export function formatJst(iso: string): string {
  const s = new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  return `${s} JST`
}
