import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react'

const base =
  'w-full rounded-xl border border-line bg-surface2 px-3 py-2 text-sm text-fg transition-all placeholder:text-faint focus:outline-none focus:ring-1 focus:ring-accent'

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-wider text-faint">
      {children}
    </label>
  )
}

export function FieldShell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

export function TextField({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldShell label={label}>
      <input className={base} {...props} />
    </FieldShell>
  )
}

export function NumberField({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldShell label={label}>
      <input type="number" className={base} {...props} />
    </FieldShell>
  )
}

export function TextArea({
  label,
  ...props
}: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldShell label={label}>
      <textarea className={`${base} min-h-[80px]`} {...props} />
    </FieldShell>
  )
}

export function SelectField({
  label,
  options,
  ...props
}: { label: string; options: { value: string; label: string }[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FieldShell label={label}>
      <select className={base} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface2 px-3 py-2.5">
      <span className="text-sm font-medium text-fg">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-all ${checked ? 'bg-accent' : 'bg-line'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
        />
      </button>
    </label>
  )
}
