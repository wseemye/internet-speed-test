import { useState } from 'react'
import { flushSync } from 'react-dom'

type Theme = 'light' | 'dark'

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** Switches between light and dark mode. The change dissolves where the browser supports it. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  const apply = () => {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Private mode can block storage. The theme still changes for this visit.
    }
    // Update the icon in the same frame, so the cross-fade captures it too.
    flushSync(() => setTheme(next))
  }

  const toggle = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // View transitions snapshot the old page and cross-fade to the new one.
    if (document.startViewTransition && !reduced) document.startViewTransition(apply)
    else apply()
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`}>
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

function SunIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="5" fill="currentColor" />
      {RAYS.map((angle) => (
        <rect key={angle} x="11" y="1.5" width="2" height="3.5" rx="1" fill="currentColor" transform={`rotate(${angle} 12 12)`} />
      ))}
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" />
    </svg>
  )
}
