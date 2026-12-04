import { useRef, useState } from 'react'

type Theme = 'light' | 'dark'

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** How long colours fade when the theme changes, plus a little slack. */
const FADE_MS = 250

/**
 * Switches between light and dark mode. Colours fade in place for a moment;
 * nothing else moves, so the switch feels instant.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)
  const timer = useRef(0)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  const toggle = () => {
    const root = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduced) {
      // Colour transitions are switched on only while the theme changes,
      // so they never slow down anything else.
      root.classList.add('theme-switching')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => root.classList.remove('theme-switching'), FADE_MS)
    }
    root.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Private mode can block storage. The theme still changes for this visit.
    }
    setTheme(next)
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`}>
      <SunIcon hidden={theme !== 'dark'} />
      <MoonIcon hidden={theme === 'dark'} />
    </button>
  )
}

function iconClass(hidden: boolean): string {
  return `theme-toggle__icon ${hidden ? 'theme-toggle__icon--hidden' : ''}`
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

function SunIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg className={iconClass(hidden)} width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="5" fill="currentColor" />
      {RAYS.map((angle) => (
        <rect key={angle} x="11" y="1.5" width="2" height="3.5" rx="1" fill="currentColor" transform={`rotate(${angle} 12 12)`} />
      ))}
    </svg>
  )
}

function MoonIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg className={iconClass(hidden)} width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" />
    </svg>
  )
}
