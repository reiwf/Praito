import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const styles: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-strong',
  secondary: 'border border-line bg-surface text-fg hover:bg-surface2',
  ghost: 'text-muted hover:bg-surface2',
  danger: 'border border-rose-500/30 bg-surface text-rose-600 hover:bg-rose-500/10 dark:text-rose-300',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  )
}
