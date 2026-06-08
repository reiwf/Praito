'use client'

import { useEffect, useRef, useState } from 'react'

export function ThemeToggle() {
  const [light, setLight] = useState(false)
  const [mounted, setMounted] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setLight(document.documentElement.classList.contains('light'))
    setMounted(true)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  function toggle() {
    const next = !light
    const root = document.documentElement

    // Enable the slow cross-fade just for this switch, then remove it.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduced) {
      root.classList.add('theme-transition')
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => root.classList.remove('theme-transition'), 700)
    }

    setLight(next)
    root.classList.toggle('light', next)
    try {
      localStorage.setItem('raito-theme', next ? 'light' : 'dark')
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'}
      title={light ? 'Switch to dark theme' : 'Switch to light theme'}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-line text-sand transition-colors hover:border-amber/50 hover:text-amber-light"
    >
      {/* Show the target theme's icon. Until mounted, render nothing to avoid a mismatched flash. */}
      {mounted && (light ? <MoonIcon /> : <SunIcon />)}
    </button>
  )
}

function SunIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  )
}
