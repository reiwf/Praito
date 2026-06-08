// All guest-facing times are Japan Standard Time. Japan has no DST, so JST is a
// fixed UTC+09:00 — we can treat the booking form's wall-clock input as JST directly.

const JST_OFFSET_MS = 9 * 60 * 60 * 1000

/** Format a Date as a `datetime-local` value (`YYYY-MM-DDTHH:mm`) in JST wall time. */
export function jstInputValue(date: Date): string {
  const j = new Date(date.getTime() + JST_OFFSET_MS)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${j.getUTCFullYear()}-${p(j.getUTCMonth() + 1)}-${p(j.getUTCDate())}T${p(j.getUTCHours())}:${p(j.getUTCMinutes())}`
}

/** Convert a `datetime-local` value (interpreted as JST) to an absolute ISO instant. */
export function jstInputToISO(value: string): string {
  // value is "YYYY-MM-DDTHH:mm" — pin it to +09:00 so it's unambiguous.
  return new Date(`${value}:00+09:00`).toISOString()
}

/** Human-readable JST display, e.g. "3 Jun 2026, 08:00 JST". */
export function formatJst(iso: string): string {
  const s = new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  return `${s} JST`
}
