'use client'

/** Dark "− value +" stepper that replaces native number inputs. */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  suffix,
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number
  suffix?: string
}) {
  const clamp = (n: number) => {
    let v = n
    if (v < min) v = min
    if (max != null && v > max) v = max
    return Number(v.toFixed(2))
  }
  const atMin = value <= min
  const atMax = max != null && value >= max
  const display = Number.isInteger(value) ? String(value) : value.toFixed(1)

  const btn =
    'flex h-10 w-11 shrink-0 items-center justify-center text-lg leading-none text-sand transition-colors hover:bg-amber/10 hover:text-amber-light disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-sand'

  return (
    <div className="flex items-stretch overflow-hidden rounded-xl border border-ink-line bg-ink">
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        disabled={atMin}
        aria-label="Decrease"
        className={`${btn} border-r border-ink-line`}
      >
        −
      </button>
      <div className="flex flex-1 items-center justify-center gap-1 px-2 text-sm tabular-nums text-ivory">
        <span>{display}</span>
        {suffix && <span className="text-xs text-sand">{suffix}</span>}
      </div>
      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        disabled={atMax}
        aria-label="Increase"
        className={`${btn} border-l border-ink-line`}
      >
        +
      </button>
    </div>
  )
}
