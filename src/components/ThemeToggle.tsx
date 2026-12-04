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
      <SunMoonIcon moon={theme === 'light'} />
    </button>
  )
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

/**
 * One icon that morphs: as a sun, a small disc with rays. As a moon, the
 * rays spin and shrink away, the disc grows, and a second circle slides in
 * to cut it into a crescent.
 */
function SunMoonIcon({ moon }: { moon: boolean }) {
  return (
    <svg
      className={`sun-moon ${moon ? 'sun-moon--moon' : ''}`}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <mask id="sun-moon-cut">
        <rect width="24" height="24" fill="#fff" />
        <circle className="sun-moon__cut" cx="18" cy="6" r="8" fill="#000" />
      </mask>
      <circle className="sun-moon__body" cx="12" cy="12" r="9" fill="currentColor" mask="url(#sun-moon-cut)" />
      <g className="sun-moon__rays">
        {RAYS.map((angle) => (
          <rect key={angle} x="11" y="1.5" width="2" height="3.5" rx="1" fill="currentColor" transform={`rotate(${angle} 12 12)`} />
        ))}
      </g>
    </svg>
  )
}
