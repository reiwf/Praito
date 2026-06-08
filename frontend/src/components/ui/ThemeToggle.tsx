import { Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false)
  const [mounted, setMounted] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'))
    setMounted(true)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  function toggle() {
    const next = !dark
    const root = document.documentElement

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-transition')
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => root.classList.remove('theme-transition'), 700)
    }

    setDark(next)
    root.classList.toggle('dark', next)
    try {
      localStorage.setItem('raito-theme', next ? 'dark' : 'light')
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-accent/50 hover:text-accent ${className}`}
    >
      {mounted && (dark ? <Sun className="h-[18px] w-[18px]" strokeWidth={1.6} /> : <Moon className="h-4 w-4" strokeWidth={1.6} />)}
    </button>
  )
}
